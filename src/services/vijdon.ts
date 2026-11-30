import { StorageService } from './storage';
import { VijdonProduct, User } from '../types';

// Vijdon burchagi: coin evaziga mahsulot sotib olish. Admin mahsulot qo'shadi.

function nowISO() { return new Date().toISOString(); }

export const vijdon = {
  getProducts(): VijdonProduct[] {
    return StorageService.getVijdonProducts().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  /** Admin mahsulot qo'shadi */
  addProduct(adminId: string, data: { title: string; priceCoins: number; description?: string; imageUrl?: string; category?: string; stock?: number }): { success: boolean; message: string; product?: VijdonProduct } {
    const title = data.title.trim();
    if (!title) return { success: false, message: 'Mahsulot nomini kiriting!' };
    if (isNaN(data.priceCoins) || data.priceCoins < 0) return { success: false, message: 'Narx (coin) noto‘g‘ri!' };
    const product: VijdonProduct = {
      id: 'vp_' + Date.now() + Math.random().toString(36).slice(2, 5),
      title,
      description: data.description?.trim() || undefined,
      priceCoins: Math.floor(data.priceCoins),
      imageUrl: data.imageUrl?.trim() || undefined,
      category: data.category?.trim() || undefined,
      stock: data.stock === undefined || data.stock === null || isNaN(Number(data.stock)) ? undefined : Math.max(0, Math.floor(Number(data.stock))),
      createdAt: nowISO(),
      addedBy: adminId,
    };
    StorageService.addVijdonProduct(product);
    return { success: true, message: 'Mahsulot qo‘shildi!', product };
  },

  removeProduct(id: string) { StorageService.removeVijdonProduct(id); },

  updateProduct(updated: VijdonProduct) { StorageService.updateVijdonProduct(updated); },

  /** Coin evaziga sotib olish. Balans + stok tekshiruvi. */
  buy(user: User, productId: string): { success: boolean; message: string; user?: User; product?: VijdonProduct } {
    const products = StorageService.getVijdonProducts();
    const product = products.find(p => p.id === productId);
    if (!product) return { success: false, message: 'Mahsulot topilmadi.' };

    // eng so'nggi holatni qayta o'qish
    const fresh = StorageService.getCurrentUser() || user;
    if ((fresh.coins || 0) < product.priceCoins) {
      return { success: false, message: `Yetarli coin yo‘q! Kerak: ${product.priceCoins}, bor: ${fresh.coins || 0}.` };
    }
    if (product.stock !== undefined && product.stock <= 0) return { success: false, message: 'Bu mahsulot tugagan.' };

    // coinni ayirish
    const updatedUser = StorageService.addCoinsAndXp(fresh.id, -product.priceCoins, 0);
    // stokni kamaytirish
    const updatedProduct: VijdonProduct = product.stock === undefined
      ? product
      : { ...product, stock: Math.max(0, product.stock - 1) };
    StorageService.updateVijdonProduct(updatedProduct);

    // xarid yozuvi (inventory) + bildirishnoma + audit
    if (updatedUser) {
      updatedUser.inventory = [...(updatedUser.inventory || []), `vijdon:${product.title}`];
      StorageService.updateUser(updatedUser);
    }
    StorageService.addNotification({ title: 'Vijdon burchagi', body: `"${product.title}" sotib olindi (-${product.priceCoins} coin)`, type: 'system', userId: fresh.id, link: 'vijdon' });
    StorageService.audit('vijdon_purchase', `${fresh.fullName}: ${product.title} (-${product.priceCoins} coin)`, fresh.id);

    return { success: true, message: `"${product.title}" sotib olindi! -${product.priceCoins} coin.`, user: updatedUser || fresh, product: updatedProduct };
  },
};
