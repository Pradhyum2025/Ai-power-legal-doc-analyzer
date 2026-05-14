import { useState, useCallback, useRef } from 'react';
import Icon from '../Icon';

const UploadDocumentModal = ({ isOpen, onClose, onUpload, uploadingFile, uploadProgress }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [documentName, setDocumentName] = useState('');
  const [documentType, setDocumentType] = useState('contract');
  const [tags, setTags] = useState([]);
  const [currentTag, setCurrentTag] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFile(files[0]);
    }
  }, []);

  const handleFileChange = (e) => {
    const files = e.target.files;
    if (files && files[0]) {
      handleFile(files[0]);
    }
  };

  const handleFile = (file) => {
    // Validate file type
    const validTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ];
    
    if (!validTypes.includes(file.type)) {
      alert('Please upload PDF, DOC, DOCX, or TXT files only');
      return;
    }
    
    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB');
      return;
    }
    
    setSelectedFile(file);
    setDocumentName(file.name.replace(/\.[^/.]+$/, ''));
  };

  const handleAddTag = () => {
    if (currentTag.trim() && !tags.includes(currentTag.trim())) {
      setTags([...tags, currentTag.trim()]);
      setCurrentTag('');
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Please select a file to upload');
      return;
    }
    
    setIsUploading(true);
    
    await onUpload(selectedFile, {
      name: documentName,
      documentType: documentType,
      tags: tags
    });
    
    // Reset form after upload
    setTimeout(() => {
      resetForm();
      onClose();
    }, 1500);
  };

  const resetForm = () => {
    setSelectedFile(null);
    setDocumentName('');
    setDocumentType('contract');
    setTags([]);
    setCurrentTag('');
    setIsUploading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
      <div 
        className="w-full max-w-3xl rounded-xl p-md flex flex-col gap-y-6 shadow-[0px_10px_30px_rgba(0,0,0,0.5)]"
        style={{
          background: 'rgba(30, 41, 59, 0.7)',
          backdropFilter: 'blur(12px) saturate(180%)',
          border: '1px solid rgba(51, 65, 85, 0.8)'
        }}
      >
        {/* Header */}
        <div className="flex justify-between items-center">
          <h3 className="font-headline-md text-headline-md text-on-surface">Upload Document</h3>
          <button 
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="text-on-surface-variant hover:text-on-surface transition-colors"
          >
            <Icon name="close" />
          </button>
        </div>

        {/* Upload Zone */}
        <div
          className={`rounded-xl p-xl flex flex-col items-center justify-center text-center gap-y-3 relative overflow-hidden transition-all cursor-pointer
            ${dragActive ? 'border-2 border-dashed border-[#10B981] bg-[#10B981]/5' : ''}
          `}
          style={{ background: '#0B1222' }}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept=".pdf,.doc,.docx,.txt"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          
          {selectedFile && !isUploading ? (
            <div className="w-full">
              <Icon name="description" className="text-[#10B981]" style={{ fontSize: 48 }} />
              <p className="font-headline-sm text-headline-sm text-on-surface mt-2">{selectedFile.name}</p>
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedFile(null);
                }}
                className="mt-2 text-error hover:text-error/80 transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <>
              <Icon name="upload_file" className="text-[#10B981]" style={{ fontSize: 48 }} />
              <div>
                <p className="font-headline-sm text-headline-sm text-on-surface">Drop your file here</p>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  or <span className="text-[#10B981] cursor-pointer hover:underline">browse files</span>
                </p>
              </div>
              <p className="font-label-md text-label-md text-on-surface-variant mt-2">
                Maximum file size: 10MB
              </p>
              <p className="font-label-md text-label-md text-on-surface-variant">
                Supported: PDF, DOC, DOCX, TXT
              </p>
            </>
          )}
        </div>

        {/* Document Details Form */}
        {selectedFile && !isUploading && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-y-4">
            <div>
              <label className="block font-label-md text-label-md text-on-surface-variant mb-1">
                Document Name
              </label>
              <input
                type="text"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                className="w-full rounded-lg px-3 py-2 font-body-md text-body-md focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                style={{
                  backgroundColor: '#0B1222',
                  border: '1px solid #334155',
                  color: '#e4e2e4'
                }}
                required
              />
            </div>

            <div>
              <label className="block font-label-md text-label-md text-on-surface-variant mb-1">
                Document Type
              </label>
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                className="w-full rounded-lg px-3 py-2 font-body-md text-body-md focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                style={{
                  backgroundColor: '#0B1222',
                  border: '1px solid #334155',
                  color: '#e4e2e4'
                }}
              >
                <option value="contract">Contract</option>
                <option value="nda">NDA</option>
                <option value="agreement">Agreement</option>
                <option value="deposition">Deposition</option>
                <option value="brief">Legal Brief</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block font-label-md text-label-md text-on-surface-variant mb-1">
                Tags (Optional)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Add tags..."
                  className="flex-1 rounded-lg px-3 py-2 font-body-md text-body-md focus:outline-none focus:ring-1 focus:ring-[#10B981]"
                  style={{
                    backgroundColor: '#0B1222',
                    border: '1px solid #334155',
                    color: '#e4e2e4'
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-3 py-2 rounded-lg bg-[#10B981]/20 text-[#10B981] hover:bg-[#10B981]/30 transition-colors"
                >
                  <Icon name="add" style={{ fontSize: 20 }} />
                </button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-surface-variant text-on-surface-variant font-label-md text-label-md"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        className="hover:text-error transition-colors"
                      >
                        <Icon name="close" style={{ fontSize: 14 }} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-x-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  onClose();
                }}
                className="px-5 py-2.5 rounded-lg border border-[#334155] text-[#F1F5F9] font-label-md text-label-md hover:bg-surface-variant transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg font-label-md text-label-md"
                style={{
                  backgroundColor: '#10B981',
                  color: 'white',
                  transition: 'all 0.2s ease-in-out'
                }}
              >
                Upload Document
              </button>
            </div>
          </form>
        )}

        {/* Upload Progress */}
        {isUploading && (
          <div className="flex flex-col gap-y-2 bg-surface-container/50 p-4 rounded-lg border border-outline-variant/30">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-x-3">
                <Icon name="description" className="text-on-surface-variant" />
                <div>
                  <p className="font-body-sm text-body-sm text-on-surface font-semibold">
                    {selectedFile?.name}
                  </p>
                  <p className="font-label-md text-label-md text-on-surface-variant">
                    Uploading...
                  </p>
                </div>
              </div>
              <span className="font-body-sm text-body-sm text-[#10B981] font-bold">
                {uploadProgress}%
              </span>
            </div>
            <div className="w-full bg-surface-dim rounded-full h-2 mt-2 border border-outline-variant/20">
              <div 
                className="bg-[#10B981] h-full rounded-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              ></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadDocumentModal;