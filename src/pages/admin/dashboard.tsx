import { useState, useEffect } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { 
  Building2, Plus, Pencil, Share2, Trash2, 
  FolderKanban, LayoutDashboard, Menu, ExternalLink
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useListProjects,
  useCreateProject,
  useUpdateProject,
  useDeleteProject,
  useGetProject,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Modal } from "@/components/shared/modal";
import { useToast } from "@/hooks/use-toast";

import { PayrollTab } from "./payroll-tab";
import { InventoryTab } from "./inventory-tab";
import { GalleryTab } from "./gallery-tab";

export default function AdminDashboard() {
  const [match, params] = useRoute("/project/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: projects = [], isLoading: loadingProjects } = useListProjects();
  const projectId = match && params?.id ? parseInt(params.id) : null;
  const { data: currentProject } = useGetProject(projectId || 0, { query: { enabled: !!projectId } });

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRenameModalOpen, setIsRenameModalOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Tabs
  const [activeTab, setActiveTab] = useState<"payroll" | "inventory" | "gallery">("payroll");

  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const deleteProject = useDeleteProject();

  // Redirect to first project if on /
  const [isRoot] = useRoute("/");
  useEffect(() => {
    if (isRoot && projects.length > 0) {
      setLocation(`/project/${projects[0].id}`);
    }
  }, [isRoot, projects, setLocation]);

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    createProject.mutate(
      { data: { name: newProjectName } },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
          setIsAddModalOpen(false);
          setNewProjectName("");
          setLocation(`/project/${data.id}`);
          toast({ title: "Project created successfully" });
        },
      }
    );
  };

  const handleRenameProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim() || !projectId) return;
    updateProject.mutate(
      { projectId, data: { name: newProjectName } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}`] });
          setIsRenameModalOpen(false);
          setNewProjectName("");
          toast({ title: "Project renamed" });
        },
      }
    );
  };

  const handleDeleteProject = () => {
    if (!projectId || !confirm("Are you sure you want to delete this entire project? This cannot be undone.")) return;
    deleteProject.mutate(
      { projectId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
          toast({ title: "Project deleted" });
          setLocation("/");
        }
      }
    );
  };

  const handleShare = () => {
    if (!currentProject) return;
    const url = `${window.location.origin}${import.meta.env.BASE_URL}client/${currentProject.shareToken}`;
    navigator.clipboard.writeText(url);
    toast({ 
      title: "Link copied!", 
      description: "Client view URL copied to clipboard.",
    });
  };

  if (loadingProjects) {
    return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background w-full">
      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-sidebar text-sidebar-foreground transform transition-transform duration-300 ease-in-out
        md:relative md:translate-x-0 border-r border-sidebar-border shadow-xl
        ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border bg-black/10">
          <Building2 className="w-6 h-6 text-sidebar-primary mr-3" />
          <span className="font-display font-bold text-lg tracking-tight">iProject<span className="text-sidebar-primary">Manager</span></span>
        </div>
        
        <div className="p-4">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">Your Projects</h3>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="w-6 h-6 bg-sidebar-accent rounded hover:bg-sidebar-primary hover:text-white transition-colors flex items-center justify-center text-sidebar-foreground/70"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1">
            {projects.length === 0 ? (
              <p className="text-sm text-sidebar-foreground/40 px-2 py-4 text-center">No projects yet.</p>
            ) : (
              projects.map(p => (
                <Link key={p.id} href={`/project/${p.id}`} className="block">
                  <div className={`
                    px-3 py-2.5 rounded-lg flex items-center gap-3 text-sm font-medium transition-all
                    ${projectId === p.id 
                      ? "bg-sidebar-primary text-white shadow-md shadow-sidebar-primary/20" 
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"}
                  `}>
                    <FolderKanban className="w-4 h-4 opacity-70" />
                    <span className="truncate">{p.name}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 max-h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-card border-b border-border flex items-center justify-between px-4 sm:px-8 shrink-0 z-10 shadow-sm relative">
          <div className="flex items-center gap-4">
            <button className="md:hidden p-2 -ml-2 text-muted-foreground" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-display font-bold text-foreground truncate max-w-[200px] sm:max-w-md">
              {currentProject ? currentProject.name : "Select a Project"}
            </h1>
            {currentProject && (
              <button 
                onClick={() => { setNewProjectName(currentProject.name); setIsRenameModalOpen(true); }}
                className="p-1.5 text-muted-foreground hover:bg-muted rounded-md transition-colors"
                title="Rename Project"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}
          </div>

          {currentProject && (
            <div className="flex items-center gap-2 sm:gap-3">
              <button 
                onClick={handleShare}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-secondary text-secondary-foreground text-sm font-medium rounded-lg hover:bg-secondary/80 transition-colors"
              >
                <Share2 className="w-4 h-4" /> Share Client View
              </button>
              <button 
                onClick={handleShare}
                className="sm:hidden p-2 text-muted-foreground hover:bg-muted rounded-lg"
              >
                <Share2 className="w-5 h-5" />
              </button>
              <div className="w-px h-6 bg-border mx-1"></div>
              <button 
                onClick={handleDeleteProject}
                className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                title="Delete Project"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          )}
        </header>

        {/* Workspace area */}
        {projectId && currentProject ? (
          <div className="flex-1 overflow-y-auto bg-background/50">
            {/* Tabs Navigation */}
            <div className="px-4 sm:px-8 pt-6 border-b border-border bg-card">
              <div className="flex gap-6 overflow-x-auto no-scrollbar">
                {(["payroll", "inventory", "gallery"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`
                      pb-4 text-sm font-medium capitalize tracking-wide transition-colors relative whitespace-nowrap
                      ${activeTab === tab ? "text-primary" : "text-muted-foreground hover:text-foreground"}
                    `}
                  >
                    {tab}
                    {activeTab === tab && (
                      <motion.div 
                        layoutId="activeTab" 
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 sm:p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab + projectId}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {activeTab === "payroll" && <PayrollTab projectId={projectId} />}
                  {activeTab === "inventory" && <InventoryTab projectId={projectId} />}
                  {activeTab === "gallery" && <GalleryTab projectId={projectId} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-background/50">
            <img src={`${import.meta.env.BASE_URL}images/empty-state.png`} alt="Empty" className="w-64 h-64 object-contain opacity-80 mb-6 drop-shadow-xl mix-blend-multiply" />
            <h2 className="text-2xl font-display font-bold text-foreground mb-2">Welcome to iProject Manager</h2>
            <p className="text-muted-foreground max-w-md mb-8">Select a project from the sidebar or create a new one to start tracking payroll, inventory, and site photos.</p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-6 py-3 bg-primary text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/25 hover:-translate-y-1 hover:shadow-xl transition-all"
            >
              Create New Project
            </button>
          </div>
        )}
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/50 md:hidden backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Modals */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Create New Project">
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">Project Name</label>
            <input 
              autoFocus
              className="w-full px-4 py-2 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              placeholder="e.g. Skyline Tower"
            />
          </div>
          <button 
            type="submit" 
            disabled={createProject.isPending || !newProjectName.trim()}
            className="w-full py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-md hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {createProject.isPending ? "Creating..." : "Create Project"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isRenameModalOpen} onClose={() => setIsRenameModalOpen(false)} title="Rename Project">
        <form onSubmit={handleRenameProject} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1">New Name</label>
            <input 
              autoFocus
              className="w-full px-4 py-2 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
            />
          </div>
          <button 
            type="submit" 
            disabled={updateProject.isPending || !newProjectName.trim()}
            className="w-full py-2.5 bg-primary text-primary-foreground font-semibold rounded-xl shadow-md hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {updateProject.isPending ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
