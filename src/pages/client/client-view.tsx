import { useRoute } from "wouter";
import { format } from "date-fns";
import { Users, PhilippinePeso, Package, Archive, Building2 } from "lucide-react";
import { useGetClientView } from "@workspace/api-client-react";
import { formatCurrency } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { X } from "lucide-react";

export default function ClientView() {
  const [, params] = useRoute("/client/:token");
  const token = params?.token || "";
  const { data, isLoading, error } = useGetClientView(token, { query: { retry: false } });
  
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-6 text-center">
        <div className="w-20 h-20 bg-destructive/10 text-destructive rounded-full flex items-center justify-center mb-6">
          <Building2 className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-display font-bold text-gray-900 mb-2">Project Not Found</h1>
        <p className="text-gray-500 max-w-md">The project link you followed is invalid or the project has been deleted.</p>
      </div>
    );
  }

  const { project, photos, workerCount, totalPayroll, inventoryCount, totalInventoryValue } = data;

  const groupedPhotos = photos.reduce((acc, photo) => {
    const date = format(new Date(photo.uploadedAt), "MMMM d, yyyy");
    if (!acc[date]) acc[date] = [];
    acc[date].push(photo);
    return acc;
  }, {} as Record<string, typeof photos>);

  return (
    <div className="min-h-screen bg-gray-50 font-sans pb-24">
      {/* Hero Header */}
      <div className="relative h-72 sm:h-80 bg-gray-900 overflow-hidden shadow-2xl">
        <img 
          src={`${import.meta.env.BASE_URL}images/client-hero-bg.png`} 
          alt="Blueprint background" 
          className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-overlay"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/60 to-transparent" />
        
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-12 max-w-7xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/20 text-primary border border-primary/30 rounded-full text-sm font-medium mb-4 w-max backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> Live Client View
          </div>
          <h1 className="text-4xl sm:text-5xl font-display font-bold text-white tracking-tight shadow-sm drop-shadow-md">
            {project.name}
          </h1>
          <p className="text-gray-300 mt-2 flex items-center gap-2">
            Started {format(new Date(project.createdAt), "MMMM yyyy")}
          </p>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10 space-y-12">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xl shadow-black/5 border border-gray-100 transform hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Users className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-gray-500 mb-1">Active Workforce</p>
            <h3 className="text-2xl sm:text-3xl font-display font-bold text-gray-900">{workerCount}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xl shadow-black/5 border border-gray-100 transform hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
              <PhilippinePeso className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-gray-500 mb-1">Labor Cost</p>
            <h3 className="text-xl sm:text-2xl font-display font-bold text-gray-900">{formatCurrency(totalPayroll)}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xl shadow-black/5 border border-gray-100 transform hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center mb-4">
              <Package className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-gray-500 mb-1">Tracked Materials</p>
            <h3 className="text-2xl sm:text-3xl font-display font-bold text-gray-900">{inventoryCount}</h3>
          </div>
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xl shadow-black/5 border border-gray-100 transform hover:-translate-y-1 transition-transform">
            <div className="w-10 h-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Archive className="w-5 h-5" />
            </div>
            <p className="text-xs sm:text-sm font-medium text-gray-500 mb-1">Inventory Value</p>
            <h3 className="text-xl sm:text-2xl font-display font-bold text-gray-900">{formatCurrency(totalInventoryValue)}</h3>
          </div>
        </div>

        {/* Gallery Section */}
        <div>
          <div className="mb-8">
            <h2 className="text-2xl font-display font-bold text-gray-900">Site Progress</h2>
            <p className="text-gray-500 mt-1">Recent visual updates from the field.</p>
          </div>

          {photos.length === 0 ? (
            <div className="bg-white border border-gray-200 border-dashed rounded-3xl p-16 text-center shadow-sm">
              <h3 className="text-lg font-bold text-gray-900">No photos uploaded yet.</h3>
              <p className="text-gray-500 mt-2">Check back later for progress updates.</p>
            </div>
          ) : (
            <div className="space-y-12">
              {Object.entries(groupedPhotos).map(([date, datePhotos]) => (
                <div key={date}>
                  <div className="flex items-center gap-4 mb-6">
                    <h3 className="text-lg font-bold text-gray-800">{date}</h3>
                    <div className="h-px bg-gray-200 flex-1" />
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
                    {datePhotos.map((photo) => (
                      <motion.div
                        layoutId={`photo-${photo.id}`}
                        key={photo.id}
                        onClick={() => setLightboxImg(photo.src)}
                        className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100 cursor-pointer shadow-sm hover:shadow-xl transition-all border border-gray-200"
                      >
                        <img 
                          src={photo.src} 
                          alt={photo.title} 
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-gray-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                          <p className="text-white text-sm font-medium drop-shadow-md truncate">{photo.title}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <footer className="mt-20 border-t border-gray-200 py-8 text-center text-gray-400 text-sm">
        <p>Powered by <span className="font-semibold text-gray-500">iProject Manager</span></p>
      </footer>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxImg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-gray-900/95 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
            onClick={() => setLightboxImg(null)}
          >
            <button 
              className="absolute top-6 right-6 sm:top-8 sm:right-8 w-12 h-12 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center transition-colors"
              onClick={() => setLightboxImg(null)}
            >
              <X className="w-6 h-6" />
            </button>
            <motion.img 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              src={lightboxImg} 
              alt="Fullscreen view" 
              className="max-w-full max-h-full object-contain rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
