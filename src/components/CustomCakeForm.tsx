import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CakeSlice,
  ImagePlus,
  MessageCircle,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitCustomerOrderApi } from '../services/publicApi';
import {
  buildCustomCakeInquiryMessage,
  buildCustomCakeInquiryUrl,
} from '../services/whatsapp';

interface CustomCakeFormProps {
  isOpen: boolean;
  onToggle: () => void;
}

const WEIGHT_OPTIONS = ['0.5 Kg', '1 Kg', '1.5 Kg', '2 Kg', '3+ Kg / Multi-Tier'];
const FLAVOUR_OPTIONS = [
  'Chocolate Truffle',
  'Black Forest',
  'Pineapple',
  'Butterscotch',
  'Red Velvet',
  'Vanilla Cream',
  'Rasmalai / Custom',
];

export const CustomCakeForm: React.FC<CustomCakeFormProps> = ({
  isOpen,
  onToggle,
}) => {
  const { settings, customer, updateCustomer } = useStore();

  const [weight, setWeight] = useState('1 Kg');
  const [flavour, setFlavour] = useState('Chocolate Truffle');
  const [cakeMessage, setCakeMessage] = useState('');
  const [deliveryDateNote, setDeliveryDateNote] = useState('');
  const [customDetails, setCustomDetails] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [validationError, setValidationError] = useState('');
  const [shareFeedback, setShareFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const canNativeShareFile = useMemo(() => {
    if (!photoFile || typeof navigator === 'undefined') return false;
    if (typeof navigator.canShare !== 'function') return false;
    try {
      return navigator.canShare({ files: [photoFile] });
    } catch {
      return false;
    }
  }, [photoFile]);

  const fullShopTitle = `${settings.shopName} (${settings.shopNameHindi})`;

  const payload = {
    customerName: customer.name,
    customerPhone: customer.phone,
    weight,
    flavour,
    cakeMessage,
    deliveryDateNote,
    customDetails,
    photoFileName: photoFile?.name ?? null,
  };

  const whatsappUrl = buildCustomCakeInquiryUrl(
    settings.whatsappNumber,
    payload,
    fullShopTitle
  );

  const formattedMessage = buildCustomCakeInquiryMessage(payload, fullShopTitle);

  const isCustomerValid =
    customer.name.trim().length >= 2 &&
    customer.phone.replace(/[^\d]/g, '').length >= 10;

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setValidationError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    setValidationError('');
    setShareFeedback('');
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemovePhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setShareFeedback('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const recordOrderBestEffort = () => {
    void submitCustomerOrderApi({
      type: 'order',
      customerName: customer.name.trim(),
      customerPhone: customer.phone.trim(),
      note: [
        `Custom Cake (${weight}, ${flavour})`,
        cakeMessage.trim() ? `Text: ${cakeMessage.trim()}` : '',
        deliveryDateNote.trim() ? `Date: ${deliveryDateNote.trim()}` : '',
        customDetails.trim() ? `Notes: ${customDetails.trim()}` : '',
        photoFile ? `Photo: ${photoFile.name}` : '',
      ]
        .filter(Boolean)
        .join(' | '),
      items: [
        {
          name: `Custom ${flavour} Cake (${weight})`,
          category: 'Cakes & Customized Cakes',
          quantity: 1,
          unitPrice: 0,
        },
      ],
      totalAmount: 0,
    });
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!isCustomerValid) {
      e.preventDefault();
      setValidationError(
        'Please enter your name and a valid 10-digit phone number first.'
      );
      return;
    }
    setValidationError('');
    recordOrderBestEffort();
    if (photoFile) {
      setShareFeedback(
        'WhatsApp chat khulne par select ki hui photo ko chat mein attach karke bhej dein.'
      );
    }
  };

  const handleSharePhotoWithDetails = async () => {
    if (!isCustomerValid) {
      setValidationError(
        'Please enter your name and a valid 10-digit phone number first.'
      );
      return;
    }
    if (!photoFile) return;

    setValidationError('');
    setShareFeedback('');
    recordOrderBestEffort();

    try {
      await navigator.clipboard?.writeText(formattedMessage).catch(() => {});
      await navigator.share({
        title: `Custom Cake Order — ${settings.shopName}`,
        text: formattedMessage,
        files: [photoFile],
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setShareFeedback(
        'Direct file share blocked by browser. Niche "Send on WhatsApp" button se message bhejein aur photo chat mein attach karein.'
      );
    }
  };

  return (
    <div className="mt-6 bg-white border border-[#E7E0D5] rounded-2xl overflow-hidden">
      <div className="px-4 sm:px-6 py-4 bg-[#FAF8F5] border-b border-[#E7E0D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#7C2D12]/10 text-[#7C2D12] inline-flex items-center justify-center shrink-0">
            <CakeSlice className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#7C2D12]">
              Custom Design Cake Form
            </p>
            <h3 className="text-base sm:text-lg font-semibold text-[#1C1917]">
              Apni Pasand ya Photo ka Naya Cake Banwayein
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E]">
              Koi dusra design chahiye? Details bharein, reference photo upload karein aur seedhe WhatsApp par bhejein.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggle}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#D6CEC2] bg-white hover:bg-[#F3EFE8] text-xs sm:text-sm font-semibold text-[#1C1917] whitespace-nowrap cursor-pointer self-start sm:self-auto"
        >
          {isOpen ? (
            <>
              <X className="w-4 h-4" />
              <span>Hide Form</span>
            </>
          ) : (
            <>
              <ImagePlus className="w-4 h-4 text-[#7C2D12]" />
              <span>Custom Cake Order</span>
            </>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label
                htmlFor="custom-cake-name"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Your Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="custom-cake-name"
                type="text"
                value={customer.name}
                onChange={(e) => {
                  setValidationError('');
                  updateCustomer({ ...customer, name: e.target.value });
                }}
                placeholder="Enter your name"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-cake-phone"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Phone Number <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="custom-cake-phone"
                type="tel"
                value={customer.phone}
                onChange={(e) => {
                  setValidationError('');
                  updateCustomer({ ...customer, phone: e.target.value });
                }}
                placeholder="10-digit WhatsApp number"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12] tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="custom-cake-weight"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Cake Weight
              </label>
              <select
                id="custom-cake-weight"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              >
                {WEIGHT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="custom-cake-flavour"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Flavour
              </label>
              <select
                id="custom-cake-flavour"
                value={flavour}
                onChange={(e) => setFlavour(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              >
                {FLAVOUR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="custom-cake-message"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Name / Message on Cake
              </label>
              <input
                id="custom-cake-message"
                type="text"
                value={cakeMessage}
                onChange={(e) => setCakeMessage(e.target.value)}
                placeholder="e.g. Happy Birthday Aarav"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              />
            </div>

            <div>
              <label
                htmlFor="custom-cake-date"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Delivery / Pickup Date &amp; Time
              </label>
              <input
                id="custom-cake-date"
                type="text"
                value={deliveryDateNote}
                onChange={(e) => setDeliveryDateNote(e.target.value)}
                placeholder="e.g. Tomorrow 6:30 PM"
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-7">
              <label
                htmlFor="custom-cake-notes"
                className="block text-xs font-medium text-[#57534E] mb-1"
              >
                Cake Design / Message Details
              </label>
              <textarea
                id="custom-cake-notes"
                rows={3}
                value={customDetails}
                onChange={(e) => setCustomDetails(e.target.value)}
                placeholder="Describe colour, theme, eggless preference, or any special changes..."
                className="w-full px-3 py-2 text-sm bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg focus:outline-none focus:border-[#7C2D12]"
              />
            </div>

            <div className="lg:col-span-5">
              <span className="block text-xs font-medium text-[#57534E] mb-1">
                Reference Photo Upload (Optional)
              </span>

              {!photoPreviewUrl ? (
                <label className="flex flex-col items-center justify-center gap-1.5 h-[86px] px-4 rounded-xl border border-dashed border-[#C7BCB0] bg-[#FAF8F5] hover:bg-[#F3EFE8] text-center cursor-pointer transition-colors">
                  <ImagePlus className="w-5 h-5 text-[#7C2D12]" />
                  <span className="text-xs font-semibold text-[#1C1917]">
                    Upload Reference Cake Photo
                  </span>
                  <span className="text-[11px] text-[#78716C]">
                    JPG, PNG, WebP
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="sr-only"
                  />
                </label>
              ) : (
                <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#E7E0D5] bg-[#FAF8F5]">
                  <img
                    src={photoPreviewUrl}
                    alt="Uploaded custom cake reference"
                    className="w-16 h-16 rounded-lg object-cover border border-[#E7E0D5] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#1C1917] truncate">
                      {photoFile?.name}
                    </p>
                    <p className="text-[11px] text-[#15803D] mt-0.5">
                      Photo selected for WhatsApp
                    </p>
                    <div className="mt-1.5 flex items-center gap-3">
                      <label className="text-[11px] font-semibold text-[#7C2D12] hover:underline cursor-pointer">
                        Change
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoChange}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {validationError && (
            <p className="text-xs font-medium text-[#DC2626]">
              {validationError}
            </p>
          )}

          {shareFeedback && (
            <p className="text-xs font-medium text-[#7C2D12] bg-[#FAF8F5] border border-[#E7E0D5] rounded-lg px-3 py-2">
              {shareFeedback}
            </p>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Send Message on WhatsApp ({settings.whatsappNumber})</span>
            </a>

            {photoFile && canNativeShareFile && (
              <button
                type="button"
                onClick={handleSharePhotoWithDetails}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#15803D] bg-white hover:bg-[#F0FDF4] text-[#15803D] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Photo + Details to WhatsApp</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
