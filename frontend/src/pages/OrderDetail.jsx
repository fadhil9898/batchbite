import { Card, Empty, Loadable, PageHeader, Stat, Tag } from "../components/ui";
import { formatDate, formatNumber, formatRupiah, orderNumber } from "../lib/format";
import { isCancelled, ORDER_STATUS, outstanding, PAYMENT_STATUS } from "../lib/orders";
import { useApi } from "../lib/useApi";

const METHODS = { TUNAI: "Tunai", TRANSFER: "Transfer", QRIS: "QRIS" };

function Payment({ payment }) {
  const details = [METHODS[payment.method], formatDate(payment.paidAt), payment.note, payment.voidReason];
  return (
    <div className="item">
      <span className="item-main">
        <b>{formatRupiah(payment.amount)}</b>
        <small>{details.filter(Boolean).join(" · ")}</small>
      </span>
      {payment.active ? (
        <Tag tone="ok">{payment.type === "PELUNASAN" ? "Pelunasan" : "Uang muka"}</Tag>
      ) : (
        <Tag tone="red">Dibatalkan</Tag>
      )}
    </div>
  );
}

export default function OrderDetail({ id }) {
  const request = useApi([`/api/orders/${encodeURIComponent(id)}`]);

  return (
    <>
      <Loadable request={request}>
        {([order]) => {
          const status = ORDER_STATUS[order.status];
          const payment = PAYMENT_STATUS[order.paymentStatus];
          return (
            <>
              <PageHeader
                title={`Pesanan ${orderNumber(order.id)}`}
                subtitle={`${order.customerName} · ${order.periodName} · ${formatDate(order.createdAt)}`}
              >
                <Tag tone={status.tone}>{status.label}</Tag>
                {!isCancelled(order) && <Tag tone={payment.tone}>{payment.label}</Tag>}
              </PageHeader>
              <div className="stats">
                <Stat label="Total tagihan" value={formatRupiah(order.totalAmount)} />
                <Stat label="Sudah dibayar" value={formatRupiah(order.paidAmount)} />
                <Stat label="Sisa tagihan" value={formatRupiah(outstanding(order))} />
              </div>
              {isCancelled(order) && (
                <div className="notice red">Pesanan dibatalkan. Tidak dihitung dalam produksi dan piutang.</div>
              )}
              {order.note && <div className="notice">Catatan: {order.note}</div>}
              <Card title="Rincian produk">
                <div>
                  {order.items.map((item) => (
                    <div className="item" key={item.productId}>
                      <span className="item-main">
                        <b>{item.productName}</b>
                        <small>
                          {formatNumber(item.quantity)} {item.unit} × {formatRupiah(item.unitPrice)}
                        </small>
                      </span>
                      <b>{formatRupiah(item.subtotal)}</b>
                    </div>
                  ))}
                </div>
              </Card>
              <Card title="Pembayaran">
                <div>
                  {order.payments.map((p) => (
                    <Payment key={p.id} payment={p} />
                  ))}
                  {order.payments.length === 0 && <Empty>Belum ada pembayaran.</Empty>}
                </div>
              </Card>
            </>
          );
        }}
      </Loadable>
      <div className="row">
        <a className="button" href="#pesanan">
          Semua pesanan
        </a>
      </div>
    </>
  );
}
