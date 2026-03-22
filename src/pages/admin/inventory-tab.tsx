import { useState } from "react";
import { motion } from "framer-motion";
import { Package, Archive, Plus, Trash2, ChevronDown } from "lucide-react";
import {
  useListInventory,
  useCreateInventoryItem,
  useUpdateInventoryItem,
  useDeleteInventoryItem,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { cn, formatCurrency } from "@/lib/utils";
import { EditableCell } from "@/components/shared/editable-cell";
import { useToast } from "@/hooks/use-toast";

export function InventoryTab({ projectId }: { projectId: number }) {
  const { data: items = [], isLoading } = useListInventory(projectId);
  const createItem = useCreateInventoryItem();
  const updateItem = useUpdateInventoryItem();
  const deleteItem = useDeleteInventoryItem();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const totalValue = items.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0);

  const handleAddItem = () => {
    createItem.mutate(
      {
        projectId,
        data: { name: "New Item", quantity: 0, unit: "pcs", unitCost: 0, status: "In Stock" },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/inventory`] });
          toast({ title: "Item added" });
        },
      }
    );
  };

  const handleUpdate = (itemId: number, field: string, value: any) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;

    let parsedValue = value;
    if (field === "quantity" || field === "unitCost") {
      parsedValue = parseFloat(value) || 0;
    }

    updateItem.mutate(
      {
        projectId,
        itemId,
        data: { [field]: parsedValue },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: [`/api/projects/${projectId}/inventory`] });
        },
      }
    );
  };

  const StatusBadge = ({ status, itemId }: { status: string; itemId: number }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    const colors = {
      "In Stock": "bg-green-100 text-green-700 border-green-200",
      "Low": "bg-yellow-100 text-yellow-700 border-yellow-200",
      "Out of Stock": "bg-red-100 text-red-700 border-red-200",
    };

    return (
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border",
            colors[status as keyof typeof colors]
          )}
        >
          {status} <ChevronDown className="w-3 h-3" />
        </button>
        
        {isOpen && (
          <div className="absolute top-full left-0 mt-1 w-36 bg-card border border-border rounded-lg shadow-lg z-10 overflow-hidden">
            {["In Stock", "Low", "Out of Stock"].map((s) => (
              <button
                key={s}
                onClick={() => {
                  handleUpdate(itemId, "status", s);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-muted transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {isOpen && <div className="fixed inset-0 z-0" onClick={() => setIsOpen(false)} />}
      </div>
    );
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading inventory...</div>;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Items Tracked</p>
            <h3 className="text-3xl font-display font-bold text-foreground">{items.length}</h3>
          </div>
        </div>
        <div className="bg-card rounded-2xl p-6 border border-border shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
            <Archive className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Total Inventory Value</p>
            <h3 className="text-3xl font-display font-bold text-foreground">{formatCurrency(totalValue)}</h3>
          </div>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
          <h3 className="font-display font-semibold text-foreground">Materials & Equipment</h3>
          <button
            onClick={handleAddItem}
            disabled={createItem.isPending}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
        <div className="overflow-x-auto pb-32">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/10 text-muted-foreground text-xs uppercase tracking-wider">
                <th className="p-4 font-medium border-b border-border">Item Name</th>
                <th className="p-4 font-medium border-b border-border w-24">Qty</th>
                <th className="p-4 font-medium border-b border-border w-24">Unit</th>
                <th className="p-4 font-medium border-b border-border w-32">Unit Cost</th>
                <th className="p-4 font-medium border-b border-border w-32">Total Value</th>
                <th className="p-4 font-medium border-b border-border w-36">Status</th>
                <th className="p-4 font-medium border-b border-border w-16"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-muted-foreground">
                    No items in inventory.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/10 transition-colors">
                    <td className="p-2">
                      <EditableCell
                        value={item.name}
                        onSave={(val) => handleUpdate(item.id, "name", val)}
                      />
                    </td>
                    <td className="p-2">
                      <EditableCell
                        type="number"
                        value={item.quantity}
                        onSave={(val) => handleUpdate(item.id, "quantity", val)}
                      />
                    </td>
                    <td className="p-2">
                      <EditableCell
                        value={item.unit}
                        onSave={(val) => handleUpdate(item.id, "unit", val)}
                      />
                    </td>
                    <td className="p-2">
                      <EditableCell
                        type="number"
                        prefix="₱"
                        value={item.unitCost}
                        onSave={(val) => handleUpdate(item.id, "unitCost", val)}
                      />
                    </td>
                    <td className="p-4 font-medium text-foreground">
                      {formatCurrency(item.quantity * item.unitCost)}
                    </td>
                    <td className="p-4">
                      <StatusBadge status={item.status} itemId={item.id} />
                    </td>
                    <td className="p-2 text-center">
                      <button
                        onClick={() => {
                          if (confirm("Delete this item?")) {
                            deleteItem.mutate(
                              { projectId, itemId: item.id },
                              {
                                onSuccess: () =>
                                  queryClient.invalidateQueries({
                                    queryKey: [`/api/projects/${projectId}/inventory`],
                                  }),
                              }
                            );
                          }
                        }}
                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
