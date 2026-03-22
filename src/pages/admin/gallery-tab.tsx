import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, Image as ImageIcon, Video, Play } from "lucide-react";
import {
  useListPhotos,
  useDeletePhoto,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");

type MediaItem = {
  id: number;
  projectId: number;
  title: string;
  src: string;
  mediaType: string;
  uploadedAt: string;
};

export function GalleryTab({ projectId }: { projectId: number }) {
  const { data: rawPhotos = [], isLoading } = useListPhotos(projectId);
  const photos = rawPhotos as MediaItem[];
  const deletePhoto = useDeletePhoto();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isUploading, setIsUploading] = useState(false);
  const [lightbox, setLightbox] = useState<MediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const groupedPhotos = photos.reduce((acc, item) => {
    const date = format(new Date(item.uploadedAt), "MMMM d, yyyy");
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {} as Record<string, MediaItem[]>);

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArr = Array.from(files);
    const totalSize = fileArr.reduce((s, f) => s + f.size, 0);
    if (totalSize > 80 * 1024 * 1024) {
      toast({ title: "Files too large", description: "Keep total upload under 80MB at a time.", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    toast({ title: `Uploading ${fileArr.length} file(s)...` });

    try {
      const promises = fileArr.map((file) => {
        const isVideo = file.type.startsWith("video/");
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            fetch(`${BASE_URL}/api/projects/${projectId}/photos`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: file.name, src: base64, mediaType: isVideo ? "video" : "image" }),
            })
              .then(r => r.json())
              .then(resolve)
              .catch(reject);
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      });

      await Promise.all(promises);
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/photos`] });
      toast({ title: "Upload complete!" });
    } catch (err) {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading media...</div>;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-display font-bold text-foreground">Progress Gallery</h2>
          <p className="text-muted-foreground text-sm">Photos and videos from the site</p>
        </div>

        <input
          type="file"
          multiple
          accept="image/*,video/*"
          className="hidden"
          ref={fileInputRef}
          onChange={handleFileChange}
        />

        <button
          onClick={handleUploadClick}
          disabled={isUploading}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-semibold text-sm shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:pointer-events-none"
        >
          {isUploading
            ? <span className="animate-pulse">Uploading...</span>
            : <><Upload className="w-4 h-4" /> Upload Photos / Videos</>
          }
        </button>
      </div>

      {photos.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl p-12 text-center flex flex-col items-center gap-3">
          <div className="flex gap-3">
            <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center text-muted-foreground">
              <ImageIcon className="w-7 h-7" />
            </div>
            <div className="w-14 h-14 bg-muted rounded-2xl flex items-center justify-center text-muted-foreground">
              <Video className="w-7 h-7" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-foreground">No media yet</h3>
          <p className="text-muted-foreground text-sm max-w-md">Upload photos and videos to track site progress and share with clients.</p>
        </div>
      ) : (
        <div className="space-y-10">
          {Object.entries(groupedPhotos).map(([date, items]) => (
            <div key={date}>
              <h3 className="text-sm font-semibold text-muted-foreground mb-4 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary/50" />
                {date}
                <span className="font-normal opacity-60">
                  ({items.filter(i => i.mediaType !== "video").length} photos, {items.filter(i => i.mediaType === "video").length} videos)
                </span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    className="group relative aspect-square rounded-xl overflow-hidden bg-muted cursor-pointer shadow-sm hover:shadow-md transition-all border border-border"
                    onClick={() => setLightbox(item)}
                  >
                    {item.mediaType === "video" ? (
                      <>
                        <video
                          src={item.src}
                          className="w-full h-full object-cover"
                          muted
                          preload="metadata"
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                            <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                          </div>
                        </div>
                      </>
                    ) : (
                      <img
                        src={item.src}
                        alt={item.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                      <p className="text-white text-xs truncate drop-shadow-md">{item.title}</p>
                    </div>

                    {item.mediaType === "video" && (
                      <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-xs px-2 py-0.5 rounded-full flex items-center gap-1">
                        <Video className="w-3 h-3" /> Video
                      </div>
                    )}

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete this ${item.mediaType}?`)) {
                          deletePhoto.mutate(
                            { projectId, photoId: item.id },
                            { onSuccess: () => queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/photos`] }) }
                          );
                        }
                      }}
                      className="absolute top-2 right-2 w-7 h-7 bg-black/50 backdrop-blur-sm text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-destructive transition-all"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <button
              className="absolute top-6 right-6 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors z-10"
              onClick={() => setLightbox(null)}
            >
              <X className="w-5 h-5" />
            </button>

            {lightbox.mediaType === "video" ? (
              <motion.video
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                src={lightbox.src}
                controls
                autoPlay
                className="max-w-full max-h-full rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <motion.img
                initial={{ scale: 0.9 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.9 }}
                src={lightbox.src}
                alt={lightbox.title}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            )}

            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-sm truncate max-w-xs text-center">
              {lightbox.title}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
