import { StorageService } from './storage';
import { ClassifiedItem, User } from '../types';

// Savdo (o'quvchilar bozori): e'lon + "men olaman". 
// QOLGAN MIQDORNI kamaytiradi; 1 bo'lsa olib ketilgach savdo ro'yxatidan chiqadi (sold).

function nowISO() { return new Date().toISOString(); }

export const classifieds = {
  /** Faol savdodagi buyumlar (qolgan>0, status active), yangilari birinchi */
  getActive(userId?: string): ClassifiedItem[] {
    return StorageService.getClassifieds()
      .filter(i => i.status === 'active' && i.quantity > 0)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  getSold(): ClassifiedItem[] {
    return StorageService.getClassifieds().filter(i => i.status === 'sold').sort((a, b) => (b.claimedAt || '').localeCompare(a.claimedAt || ''));
  },

  getMine(userId: string): ClassifiedItem[] {
    return StorageService.getClassifieds().filter(i => i.ownerId === userId);
  },

  /** O'quvchi o'zi ortib qolgan narsani e'lon qiladi */
  addListing(user: User, data: {
    title: string; price: number; quantity: number; className: string;
    category?: string; description?: string; contact?: string; photoUrl?: string;
  }): { success: boolean; message: string; item?: ClassifiedItem } {
    const title = data.title.trim();
    if (!title) return { success: false, message: 'Tovar nomini kiriting!' };
    if (!data.className.trim()) return { success: false, message: 'Sinfingizni kiriting!' };
    if (!user.fullName.trim()) return { success: false, message: 'Ism familyangizni kiriting!' };
    if (isNaN(data.price) || data.price < 0) return { success: false, message: 'Narx noto‘g‘ri!' };
    const quantity = Math.max(1, Math.floor(data.quantity || 1));

    const item: ClassifiedItem = {
      id: 'cl_' + Date.now() + Math.random().toString(36).slice(2, 5),
      title,
      category: data.category?.trim() || undefined,
      description: data.description?.trim() || undefined,
      price: Math.round(data.price),
      quantity,
      className: data.className.trim(),
      ownerId: user.id,
      ownerName: user.fullName,
      ownerClass: data.className.trim(),
      contact: data.contact?.trim() || undefined,
      photoUrl: data.photoUrl?.trim() || undefined,
      status: 'active',
      createdAt: nowISO(),
    };
    StorageService.addClassified(item);
    return { success: true, message: 'E‘lon qo‘shildi!', item };
  },

  /**
   * "Men olaman" — boshqa odam buyumni oladi.
   * qolgan miqdorni 1 kamaytiradi; 0 bo'lsa status='sold' + savdo ro'yxatidan chiqadi.
   * (Eng so'nggi holatni qayta o'qib, recheck qiladi; server-authoritative uchun backend endpoint tavsiya.)
   */
  claim(itemId: string, buyer: User): { success: boolean; message: string; item?: ClassifiedItem; soldOut?: boolean } {
    const list = StorageService.getClassifieds();
    const item = list.find(i => i.id === itemId);
    if (!item) return { success: false, message: 'E‘lon topilmadi.' };
    if (item.ownerId === buyer.id) return { success: false, message: 'O‘z e‘loningizni ololmaysiz.' };
    if (item.status !== 'active') return { success: false, message: 'Bu e‘lon savdo ro‘yxatidan chiqarilgan.' };
    if (item.quantity <= 0) return { success: false, message: 'Bu tovar tugagan.' };

    // eng so'nggi holatni qayta o'qib tekshirish (race minimal)
    const fresh = StorageService.getClassifieds().find(i => i.id === itemId);
    if (!fresh || fresh.status !== 'active' || fresh.quantity <= 0) return { success: false, message: 'Bu tovar allaqachon olingan / tugagan.' };

    const newQuantity = fresh.quantity - 1;
    const soldOut = newQuantity <= 0;
    const updated: ClassifiedItem = {
      ...fresh,
      quantity: newQuantity,
      status: soldOut ? 'sold' : 'active',
      claimedBy: soldOut ? buyer.id : fresh.claimedBy,
      claimedByName: soldOut ? buyer.fullName : fresh.claimedByName,
      claimedAt: soldOut ? nowISO() : fresh.claimedAt,
    };
    StorageService.updateClassified(updated);

    // Bildirishnoma: sotuvchiga
    StorageService.addNotification({
      title: soldOut ? 'Tovar sotildi!' : 'Buyumni oldingiz',
      body: `"${fresh.title}" — ${soldOut ? 'tugadi, savdo ro‘yxatidan chiqdi' : `qolgan: ${newQuantity}`}`,
      type: 'system', userId: fresh.ownerId, link: 'marketplace',
    });
    // Bildirishnoma: oluvchiga
    StorageService.addNotification({
      title: 'Siz olib oldingiz', body: `"${fresh.title}" — ${fresh.ownerName} (${fresh.className})`, type: 'system', userId: buyer.id, link: 'marketplace',
    });

    return {
      success: true,
      message: soldOut ? 'Tayyor! Bu tovar tugadi va savdo ro‘yxatidan chiqdi.' : `Tayyor! Qolgan: ${newQuantity}.`,
      item: updated, soldOut,
    };
  },

  /** Sotuvchi e'lonni bekor qiladi / olib tashlaydi */
  remove(itemId: string, userId: string): { success: boolean; message: string } {
    const list = StorageService.getClassifieds();
    const item = list.find(i => i.id === itemId);
    if (!item) return { success: false, message: 'E‘lon topilmadi.' };
    if (item.ownerId !== userId) return { success: false, message: 'Faqat o‘z e‘loningizni o‘chira olasiz.' };
    StorageService.removeClassified(itemId);
    return { success: true, message: 'E‘lon olib tashlandi.' };
  },
};
