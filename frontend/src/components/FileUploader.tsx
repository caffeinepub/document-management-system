import { useRef, useState } from 'react';
import { Upload, FileText, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { ExternalBlob } from '../backend';

interface FileUploaderProps {
  onFileUploaded: (blob: ExternalBlob, fileName: string) => void;
  onClear?: () => void;
  uploadedFileName?: string;
}

export default function FileUploader({ onFileUploaded, onClear, uploadedFileName }: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(uploadedFileName ?? null);

  const handleFile = async (file: File) => {
    if (file.type !== 'application/pdf') {
      setError('Only PDF files are accepted.');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File size must be under 50MB.');
      return;
    }

    setError(null);
    setIsUploading(true);
    setProgress(0);
    setFileName(file.name);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const blob = ExternalBlob.fromBytes(bytes).withUploadProgress((pct) => {
        setProgress(pct);
      });
      onFileUploaded(blob, file.name);
    } catch (err) {
      setError('Failed to process file. Please try again.');
      setFileName(null);
    } finally {
      setIsUploading(false);
      setProgress(100);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleClear = () => {
    setFileName(null);
    setProgress(0);
    setError(null);
    if (inputRef.current) inputRef.current.value = '';
    onClear?.();
  };

  if (fileName && !isUploading) {
    return (
      <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border border-border">
        <FileText className="w-5 h-5 text-accent flex-shrink-0" />
        <span className="text-sm font-medium flex-1 truncate">{fileName}</span>
        <Button variant="ghost" size="icon" onClick={handleClear} className="w-7 h-7">
          <X className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        className={cn(
          'border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors',
          isDragging ? 'border-accent bg-accent/5' : 'border-border hover:border-accent/50 hover:bg-muted/30',
          isUploading && 'pointer-events-none opacity-70'
        )}
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
        />
        <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm font-medium text-foreground">
          {isUploading ? 'Processing...' : 'Drop PDF here or click to browse'}
        </p>
        <p className="text-xs text-muted-foreground mt-1">PDF files only, max 50MB</p>
      </div>
      {isUploading && <Progress value={progress} className="h-1.5" />}
      {error && (
        <div className="flex items-center gap-2 text-destructive text-xs">
          <AlertCircle className="w-3.5 h-3.5" />
          {error}
        </div>
      )}
    </div>
  );
}
