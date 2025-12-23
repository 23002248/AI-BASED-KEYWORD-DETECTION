import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

interface AddContactFormProps {
  onAdd: (name: string, phone: string) => void;
}

const AddContactForm = ({ onAdd }: AddContactFormProps) => {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const { toast } = useToast();

  // Only allow digits, max 10
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 10);
    setPhone(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      toast({
        title: "Name required",
        description: "Please enter a contact name.",
        variant: "destructive",
      });
      return;
    }

    if (trimmedPhone.length !== 10) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid 10-digit Indian mobile number.",
        variant: "destructive",
      });
      return;
    }

    // Format with +91 prefix for Indian numbers
    const formattedPhone = `+91${trimmedPhone}`;
    
    onAdd(trimmedName, formattedPhone);
    setName("");
    setPhone("");
    
    toast({
      title: "Contact added",
      description: `${trimmedName} (+91 ${trimmedPhone}) has been added.`,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6 bg-card rounded-xl border border-border shadow-soft">
      <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
        <UserPlus className="w-5 h-5 text-primary" />
        Add Emergency Contact
      </h3>
      
      <div className="space-y-2">
        <Label htmlFor="name" className="text-sm font-medium text-foreground">
          Name
        </Label>
        <Input
          id="name"
          type="text"
          placeholder="Contact name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bg-background border-input"
          maxLength={100}
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="phone" className="text-sm font-medium text-foreground">
          Phone Number (India)
        </Label>
        <div className="flex">
          <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-input bg-muted text-muted-foreground text-sm">
            +91
          </span>
          <Input
            id="phone"
            type="tel"
            inputMode="numeric"
            placeholder="9876543210"
            value={phone}
            onChange={handlePhoneChange}
            className="bg-background border-input rounded-l-none"
            maxLength={10}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Enter 10-digit mobile number ({phone.length}/10)
        </p>
      </div>
      
      <Button type="submit" variant="hero" className="w-full" disabled={phone.length !== 10 || !name.trim()}>
        Add Contact
      </Button>
    </form>
  );
};

export default AddContactForm;
