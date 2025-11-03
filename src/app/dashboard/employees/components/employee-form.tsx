
'use client';

import * as React from 'react';
import Image from 'next/image';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Loader2, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { type Employee } from '@/lib/types';
import { useFirestore, setDocumentNonBlocking, useAuth } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { placeholderImages } from '@/lib/placeholder-images';
import { createEmployeeUser } from '@/app/actions';
import { createUserWithEmailAndPassword } from 'firebase/auth';

const employeeFormSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
  department: z.string().min(1, 'Department is required'),
  role: z.enum(['Admin', 'HR', 'Team Leader', 'Employee', 'IT Support']),
  status: z.enum(['Active', 'Inactive']),
  joiningDate: z.date({ required_error: 'Joining date is required.' }),
  cnic: z.string().optional(),
  contact: z.string().optional(),
  avatar: z.string().optional(),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
}).refine((data) => {
    // When creating a new employee, password is required
    if (!data.cnic) { // A proxy for new employee, since cnic is not on the base type
        if (!data.password || data.password.length < 6) return false;
        return data.password === data.confirmPassword;
    }
    // When editing, if one password field is filled, they must match
    if (data.password || data.confirmPassword) {
        return data.password === data.confirmPassword;
    }
    return true; // Passwords are not required for editing, so no validation needed
}, {
  message: "Passwords don't match or are too short.",
  path: ['confirmPassword'],
});


type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

interface EmployeeFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  employee?: Employee | null;
}

export function EmployeeForm({
  isOpen,
  onOpenChange,
  employee,
}: EmployeeFormProps) {
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      name: '',
      email: '',
      department: '',
      role: 'Employee',
      status: 'Active',
      joiningDate: new Date(),
      cnic: '',
      contact: '',
      avatar: '',
      password: '',
      confirmPassword: '',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
      if (employee) {
        form.reset({
          ...employee,
          joiningDate: new Date(employee.joiningDate),
          password: '',
          confirmPassword: '',
        });
        setAvatarPreview(employee.avatar);
      } else {
        const randomAvatar = `https://picsum.photos/seed/${Math.random()}/150/150`;
        form.reset({
          name: '',
          email: '',
          department: '',
          role: 'Employee',
          status: 'Active',
          joiningDate: new Date(),
          cnic: '',
          contact: '',
          avatar: randomAvatar,
          password: '',
          confirmPassword: '',
        });
        setAvatarPreview(randomAvatar);
      }
    }
  }, [employee, form, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
        const randomAvatar = placeholderImages[Math.floor(Math.random() * placeholderImages.length)].imageUrl;
        form.setValue('avatar', randomAvatar);
         toast({
          title: 'Image Selected',
          description: 'A new placeholder image has been assigned. Click Save to apply.',
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCnicChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/[^\d]/g, '');
    if (value.length > 13) value = value.slice(0, 13);
    
    let formattedValue = '';
    if (value.length > 5) {
        formattedValue += value.substring(0, 5) + '-';
        if (value.length > 12) {
            formattedValue += value.substring(5, 12) + '-' + value.substring(12);
        } else {
            formattedValue += value.substring(5);
        }
    } else {
        formattedValue = value;
    }
    
    form.setValue('cnic', formattedValue);
  };
  
  const handleContactChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/[^\d]/g, '');
    if (!value.startsWith('92')) {
        if (value.length > 0) value = '92' + value;
        else value = '92';
    }
    value = '+' + value;

    if (value.length > 13) value = value.slice(0, 13);

    let formattedValue = value;
    if (value.length > 3) {
      formattedValue = `${value.slice(0, 3)} ${value.slice(3, 6)}`;
      if (value.length > 6) {
        formattedValue += `-${value.slice(6)}`;
      }
    }
    
    form.setValue('contact', formattedValue);
  };

  const onSubmit = async (values: EmployeeFormValues) => {
    if (!firestore || !auth) return;
    setIsSubmitting(true);
    
    const employeeData = {
      name: values.name,
      email: values.email,
      department: values.department,
      role: values.role,
      status: values.status,
      joiningDate: values.joiningDate.toISOString(),
      cnic: values.cnic,
      contact: values.contact,
      avatar:
        values.avatar ||
        `https://picsum.photos/seed/${values.email}/150/150`,
    };

    try {
      if (employee) {
        // This is an existing employee, just update their data in Firestore.
        const employeeRef = doc(firestore, 'employees', employee.id);
        setDocumentNonBlocking(employeeRef, employeeData, { merge: true });
        
        const userRef = doc(firestore, 'users', employee.id);
        setDocumentNonBlocking(userRef, { 
            name: employeeData.name, 
            email: employeeData.email,
            avatar: employeeData.avatar,
            role: employeeData.role
        }, { merge: true });
        
        toast({
          title: 'Employee Updated',
          description: `${values.name}'s profile has been updated.`,
        });
        onOpenChange(false);
      } else {
        // This is a new employee. First create auth user, then create Firestore docs.
        if (!values.password || values.password.length < 6) {
          form.setError('password', { type: 'manual', message: 'Password must be at least 6 characters.' });
          setIsSubmitting(false);
          return;
        }

        try {
          // Use the main app's auth instance for user creation on the client
          const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
          const user = userCredential.user;

          // Now that auth user is created, call the server action to create Firestore documents.
          const result = await createEmployeeUser(user.uid, employeeData);

          if (result.success) {
              toast({
                title: 'Employee Added',
                description: `${values.name} has been added to the system.`,
              });
              onOpenChange(false);
          } else {
              // This might happen if Firestore rules fail on the server action.
              toast({
                  variant: 'destructive',
                  title: 'Failed to Save Employee Data',
                  description: result.error,
              });
          }
        } catch (authError: any) {
          // Handle auth-specific errors like email-already-in-use
          let errorMessage = "An error occurred during sign-up.";
          if (authError.code === 'auth/email-already-in-use') {
            errorMessage = 'This email address is already in use by another account.';
          } else if (authError.code === 'auth/weak-password') {
            errorMessage = 'The password is too weak. Please use a stronger password.';
          }
          toast({
            variant: 'destructive',
            title: 'Failed to Create Employee Account',
            description: errorMessage,
          });
        }
      }
    } catch (error) {
      // Catch any other unexpected errors during the process
      console.error('Error saving employee:', error);
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'An unexpected error occurred while saving employee details.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentAvatar = avatarPreview || employee?.avatar || `https://picsum.photos/seed/placeholder/150/150`;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {employee ? 'Edit Employee' : 'Add New Employee'}
          </DialogTitle>
          <DialogDescription>
            {employee
              ? "Update the employee's details."
              : 'Fill in the details to add a new employee and create their login.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 py-4"
          >
            <div className="md:col-span-1 flex flex-col items-center gap-4">
               <Image
                    src={currentAvatar}
                    alt="Employee avatar"
                    width={128}
                    height={128}
                    className="rounded-full object-cover aspect-square border"
                    data-ai-hint="person face"
                />
                 <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/png, image/jpeg, image/gif"
                />
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
                    <UploadCloud className="mr-2 h-4 w-4" />
                    Upload Image
                </Button>
            </div>
            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                        <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                        <Input placeholder="john.doe@example.com" {...field} disabled={!!employee} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                {!employee && (
                    <>
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Password</FormLabel>
                                <FormControl>
                                    <Input type="password" placeholder="••••••••" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="confirmPassword"
                            render={({ field }) => (
                                <FormItem>
                                <FormLabel>Confirm Password</FormLabel>
                                <FormControl>
                                    <Input type="password" placeholder="••••••••" {...field} />
                                </FormControl>
                                <FormMessage />
                                </FormItem>
                            )}
                        />
                    </>
                )}
                <FormField
                control={form.control}
                name="department"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Department</FormLabel>
                    <FormControl>
                        <Input placeholder="Engineering" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select
                        onValueChange={field.onChange}
                        value={field.value}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        <SelectItem value="Admin">Admin</SelectItem>
                        <SelectItem value="HR">HR</SelectItem>
                        <SelectItem value="Team Leader">Team Leader</SelectItem>
                        <SelectItem value="Employee">Employee</SelectItem>
                        <SelectItem value="IT Support">IT Support</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                  control={form.control}
                  name="cnic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>CNIC</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="12345-1234567-1"
                          {...field}
                          onChange={handleCnicChange}
                          maxLength={15}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                control={form.control}
                name="contact"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Contact Number</FormLabel>
                    <FormControl>
                        <Input placeholder="+92 300-1234567" {...field} onChange={handleContactChange} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="joiningDate"
                render={({ field }) => (
                    <FormItem className="flex flex-col">
                    <FormLabel>Joining Date</FormLabel>
                    <Popover>
                        <PopoverTrigger asChild>
                        <FormControl>
                            <Button
                            variant={'outline'}
                            className={cn(
                                'w-full pl-3 text-left font-normal',
                                !field.value && 'text-muted-foreground'
                            )}
                            >
                            {field.value ? (
                                format(field.value, 'PPP')
                            ) : (
                                <span>Pick a date</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                        </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                            date > new Date() || date < new Date('1900-01-01')
                            }
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select
                        onValueChange={field.onChange}
                        value={field.value}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>

            <DialogFooter className="md:col-span-3 mt-4 pt-4 border-t">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  employee ? 'Save Changes' : 'Create Employee'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
