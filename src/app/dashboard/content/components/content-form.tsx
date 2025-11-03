'use client';

import * as React from 'react';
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
import { Loader2, UploadCloud } from 'lucide-react';
import { type Content } from '@/lib/types';
import { useFirestore, setDocumentNonBlocking, addDocumentNonBlocking } from '@/firebase';
import { collection, doc, Firestore } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

const contentFormSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  category: z.enum(['Training', 'Policy', 'Notice', 'FAQ']),
  type: z.enum(['PDF', 'Image', 'Video']),
});

type ContentFormValues = z.infer<typeof contentFormSchema>;

interface ContentFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  content?: Content | null;
  firestore: Firestore;
}

export function ContentForm({
  isOpen,
  onOpenChange,
  content,
  firestore,
}: ContentFormProps) {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [fileName, setFileName] = React.useState('');

  const form = useForm<ContentFormValues>({
    resolver: zodResolver(contentFormSchema),
    defaultValues: {
      title: '',
      category: 'Policy',
      type: 'PDF',
    },
  });

  React.useEffect(() => {
    if (isOpen) {
        form.reset(content || {
            title: '',
            category: 'Policy',
            type: 'PDF',
        });
        setFileName('');
    }
  }, [content, form, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileName(e.target.files[0].name);
    }
  };

  const onSubmit = async (values: ContentFormValues) => {
    setIsSubmitting(true);
    
    // In a real application, you would upload the file to Firebase Storage
    // and get the download URL here.
    const fileUrl = '#'; // Placeholder URL

    const contentData = {
      ...values,
      url: content?.url || fileUrl,
      uploadDate: content?.uploadDate || new Date().toISOString(),
    };

    try {
      if (content) {
        const contentRef = doc(firestore, 'content', content.id);
        setDocumentNonBlocking(contentRef, contentData, { merge: true });
        toast({
          title: 'Content Updated',
          description: `${values.title} has been updated.`,
        });
      } else {
        const contentRef = collection(firestore, 'content');
        const newDocRef = doc(contentRef);
        setDocumentNonBlocking(newDocRef, { ...contentData, id: newDocRef.id }, { merge: true });
        toast({
          title: 'Content Uploaded',
          description: `${values.title} has been added to the library.`,
        });
      }
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving content:', error);
      toast({
        variant: 'destructive',
        title: 'Uh oh! Something went wrong.',
        description: 'Could not save content details.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {content ? 'Edit Content' : 'Upload New Content'}
          </DialogTitle>
          <DialogDescription>
            {content
              ? "Update the content's details."
              : 'Upload a new file to the content library.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4 py-4"
          >
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Content Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Employee Handbook 2024" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select
                        onValueChange={field.onChange}
                        value={field.value}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="Training">Training</SelectItem>
                            <SelectItem value="Policy">Policy</SelectItem>
                            <SelectItem value="Notice">Notice</SelectItem>
                            <SelectItem value="FAQ">FAQ</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>File Type</FormLabel>
                    <Select
                        onValueChange={field.onChange}
                        value={field.value}
                    >
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a type" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="PDF">PDF</SelectItem>
                            <SelectItem value="Image">Image</SelectItem>
                            <SelectItem value="Video">Video</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
                />
            </div>

            {!content && (
              <FormItem>
                <FormLabel>File</FormLabel>
                <FormControl>
                    <div className="relative">
                        <Input type="file" className="h-auto p-0 border-0 opacity-0 absolute inset-0 z-10 cursor-pointer" onChange={handleFileChange} />
                        <div className="flex justify-center items-center flex-col gap-2 w-full rounded-md border-2 border-dashed border-input bg-background/50 p-6 text-center">
                            <UploadCloud className="h-8 w-8 text-muted-foreground" />
                            <p className="text-sm text-muted-foreground">{fileName || "Click or drag file to this area to upload"}</p>
                        </div>
                    </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}

            <DialogFooter className="pt-4">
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
                  content ? 'Save Changes' : 'Upload'
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
