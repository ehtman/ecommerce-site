/**
 * src/components/common/ImageUploader.jsx – pick, check, upload and order product images.
 *
 * WHAT: A grid of the current images (the first one is the "Main" image) plus an "Add image"
 *       tile. Choosing (or dropping) files checks each one in the browser, uploads it right
 *       away as multipart/form-data, and adds the returned { url, publicId } to the list.
 * WHY UPLOAD IMMEDIATELY? The product form then only sends small JSON with image URLs. Big
 *       files never travel inside the product request, and the admin sees progress per image.
 * ORPHANS: an image uploaded but then removed BEFORE saving would stay on Cloudinary forever,
 *       so we delete it right away. Images already saved on the product (`savedIds`) are left
 *       alone: the server deletes those when the edited product is saved.
 * WHERE: ProductFormPage → THIS → adminApi.uploadImage → POST /api/uploads/image
 * USED BY: pages/admin/ProductFormPage.jsx
 *
 * Props:
 *   images            [{ url, publicId }] – the current list (controlled by the parent)
 *   onChange(list)    called with the new list after an upload or a removal
 *   max               how many images are allowed in total
 *   folder            Cloudinary folder name the server should use
 *   onUploadingChange(bool) lets the parent disable "Save" while an upload is running
 *   savedIds          publicIds that are already saved on the product
 */
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { ImagePlus, X } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import { thumb } from '../../utils/format';
import { IMAGE_UPLOAD } from '../../utils/constants';
import Spinner from './Spinner';

export default function ImageUploader({
  images,
  onChange,
  max = IMAGE_UPLOAD.MAX_FILES,
  folder = 'products',
  onUploadingChange,
  savedIds = [],
}) {
  // useRef = a box that keeps a value between renders WITHOUT re-rendering. Here it holds the
  // hidden <input type="file">, so our nice button can "click" it for us.
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(null); // progress 0–100 while uploading, else null
  const [dragOver, setDragOver] = useState(false); // highlight the tile while a file is dragged over

  async function handleFiles(fileList) {
    // Never go over the limit: only take as many files as there are free slots
    const files = Array.from(fileList).slice(0, max - images.length);
    if (!files.length) {
      toast.error(`You can add at most ${max} images`);
      return;
    }

    let current = images; // a local copy, because `images` (a prop) won't update mid-loop
    setUploading(0);
    onUploadingChange?.(true); // `?.()` = call it only if the parent passed it
    for (const file of files) {
      // 1) Check in the browser first (the server checks again: never trust the client)
      if (!IMAGE_UPLOAD.TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG, WEBP allowed`);
        continue; // skip this file, try the next one
      }
      if (file.size > IMAGE_UPLOAD.MAX_BYTES) {
        toast.error(`${file.name}: each image must be 2 MB or less`);
        continue;
      }
      try {
        // 2) Upload ONE file at a time (await inside the loop), so progress is per image
        const res = await adminApi.uploadImage(file, folder, setUploading);
        current = [...current, res.data]; // res.data = { url, publicId }
        onChange(current); // show it immediately, even if a later file fails
      } catch (err) {
        toast.error(err.message);
      }
    }
    setUploading(null);
    onUploadingChange?.(false);
    // Reset the input, so choosing the SAME file again still fires onChange
    if (inputRef.current) inputRef.current.value = '';
  }

  function remove(index) {
    const img = images[index];
    // A fresh upload that was never saved → delete it now (no orphan files on Cloudinary).
    // `.catch(() => {})`: if that clean-up fails, the admin can't do anything about it anyway.
    if (!savedIds.includes(img.publicId)) adminApi.deleteUpload(img.publicId).catch(() => {});
    onChange(images.filter((_, i) => i !== index));
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
        {images.map((img, i) => (
          <div
            key={img.publicId}
            className="relative aspect-square overflow-hidden rounded-lg border border-gray-200"
          >
            <img
              src={thumb(img.url, 200)}
              alt={i === 0 ? 'Main product view' : `Product view ${i + 1}`}
              className="h-full w-full object-cover"
            />
            {i === 0 && (
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-[10px] text-white">
                Main
              </span>
            )}
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`Remove image ${i + 1}`}
              className="absolute top-1 right-1 rounded-full bg-white/90 p-1 text-danger shadow hover:bg-white"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {/* The "Add image" tile disappears once the limit is reached */}
        {images.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            // Drag & drop: preventDefault() on dragover is what ALLOWS a drop here
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault(); // stop the browser from opening the dropped file
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
            disabled={uploading !== null}
            className={`flex aspect-square flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed text-xs text-gray-500 ${
              dragOver ? 'border-primary bg-blue-50' : 'border-gray-300 hover:border-primary'
            }`}
          >
            {uploading !== null ? (
              <>
                <Spinner size="sm" /> {uploading}%
              </>
            ) : (
              <>
                <ImagePlus size={22} aria-hidden="true" /> Add image
              </>
            )}
          </button>
        )}
      </div>
      {/* The real file picker, hidden: `accept` filters the OS dialog, `multiple` allows several */}
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_UPLOAD.TYPES.join(',')}
        multiple
        hidden
        aria-label="Upload images"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <p className="mt-2 text-xs text-gray-500">
        Up to {max} images · JPG, PNG or WEBP · max 2 MB each. The first image is the main one.
      </p>
    </div>
  );
}
