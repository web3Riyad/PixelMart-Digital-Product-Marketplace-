import { ObjectId } from 'mongodb';

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function recalculateProductRating(db, productId) {
  const stats = await db
    .collection('reviews')
    .aggregate([
      { $match: { productId: String(productId) } },
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ])
    .toArray();

  const nextRating = stats[0] ? Number(stats[0].avg.toFixed(1)) : 0;
  const nextCount = stats[0] ? stats[0].count : 0;

  const filter = ObjectId.isValid(productId)
    ? { $or: [{ _id: productId }, { _id: new ObjectId(productId) }] }
    : { _id: productId };

  await db
    .collection('products')
    .updateOne(filter, { $set: { rating: nextRating, reviewCount: nextCount } });
}

export async function getSellerPaidOrderItems(db, sellerEmail) {
  const orders = await db
    .collection('orders')
    .find({ paymentStatus: 'paid', 'items.sellerEmail': sellerEmail })
    .sort({ createdAt: -1 })
    .toArray();

  const items = [];
  for (const order of orders) {
    for (const item of order.items || []) {
      if (String(item.sellerEmail || '').toLowerCase() === sellerEmail) {
        const grossSale = Number(item.grossSale ?? item.paidPrice ?? 0);
        const commission = Number(item.commission ?? (grossSale * 0.1).toFixed(2));
        const netEarnings = Number(item.netEarnings ?? (grossSale * 0.9).toFixed(2));
        items.push({
          orderId: order._id.toString(),
          orderNumber: order.orderNumber || order._id.toString().slice(-6),
          purchaseDate: order.createdAt,
          productId: item.productId,
          productName: item.productName,
          category: item.category,
          quantity: Number(item.quantity || 1),
          grossSale,
          commission,
          netEarnings,
          buyerName: order.buyerName || '',
          transactionId: order.transactionId || '',
        });
      }
    }
  }
  return items;
}
