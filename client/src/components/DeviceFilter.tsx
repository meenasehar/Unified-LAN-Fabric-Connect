import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Plus, X } from "lucide-react";

export interface Filter {
  id: string;
  field: string;
  value: string;
}

interface DeviceFilterProps {
  filters: Filter[];
  onAddFilter: (filter: Omit<Filter, "id">) => void;
  onRemoveFilter: (id: string) => void;
}

const filterFields = [
  { value: "serialNumber", label: "Serial Number" },
  { value: "vendor", label: "Vendor" },
  { value: "deviceType", label: "Device Type" },
  { value: "branchSite", label: "Branch Site" },
  { value: "location", label: "Location" },
  { value: "status", label: "Status" },
];

export function DeviceFilter({ filters, onAddFilter, onRemoveFilter }: DeviceFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedField, setSelectedField] = useState<string>("");
  const [filterValue, setFilterValue] = useState("");

  const handleAddFilter = () => {
    if (selectedField && filterValue) {
      onAddFilter({ field: selectedField, value: filterValue });
      setSelectedField("");
      setFilterValue("");
      setIsOpen(false);
    }
  };

  const getFieldLabel = (fieldValue: string) => {
    return filterFields.find(f => f.value === fieldValue)?.label || fieldValue;
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" data-testid="button-add-filter">
            <Plus className="h-4 w-4 mr-2" />
            Add filter
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80" align="start">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Filter by</label>
              <Select value={selectedField} onValueChange={setSelectedField}>
                <SelectTrigger data-testid="select-filter-field">
                  <SelectValue placeholder="Select field" />
                </SelectTrigger>
                <SelectContent>
                  {filterFields.map((field) => (
                    <SelectItem key={field.value} value={field.value}>
                      {field.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Value</label>
              <Input
                placeholder="Enter value"
                value={filterValue}
                onChange={(e) => setFilterValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleAddFilter();
                  }
                }}
                data-testid="input-filter-value"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setIsOpen(false);
                  setSelectedField("");
                  setFilterValue("");
                }}
                data-testid="button-cancel-filter"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleAddFilter}
                disabled={!selectedField || !filterValue}
                data-testid="button-apply-filter"
              >
                Apply
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {filters.map((filter) => (
        <Badge
          key={filter.id}
          variant="secondary"
          className="gap-1 pr-1"
          data-testid={`filter-badge-${filter.id}`}
        >
          <span className="text-xs">
            {getFieldLabel(filter.field)}: {filter.value}
          </span>
          <button
            onClick={() => onRemoveFilter(filter.id)}
            className="ml-1 hover:bg-muted rounded-sm p-0.5"
            data-testid={`button-remove-filter-${filter.id}`}
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
    </div>
  );
}
