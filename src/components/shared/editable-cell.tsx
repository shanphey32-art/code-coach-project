import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

interface EditableCellProps {
  value: string | number;
  onSave: (val: string) => void;
  type?: "text" | "number";
  className?: string;
  prefix?: string;
  placeholder?: string;
}

export function EditableCell({ value, onSave, type = "text", className, prefix, placeholder }: EditableCellProps) {
  const [localVal, setLocalVal] = useState(value.toString());

  useEffect(() => {
    setLocalVal(value.toString());
  }, [value]);

  const handleBlur = () => {
    if (localVal !== value.toString()) {
      onSave(localVal);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <div className={cn("relative flex items-center group", className)}>
      {prefix && <span className="absolute left-3 text-muted-foreground text-sm pointer-events-none">{prefix}</span>}
      <input
        type={type}
        value={localVal}
        onChange={(e) => setLocalVal(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={cn(
          "w-full bg-transparent border border-transparent hover:border-border hover:bg-black/5 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-md py-1.5 transition-all outline-none text-sm",
          prefix ? "pl-7 pr-2" : "px-2"
        )}
      />
    </div>
  );
}
