import { useState } from "react";
import EditOrder from "../components/EditOrder";
import OrderStatusDialog from "../components/OrderStatusDialog";
import { CancelPaymentDialog, PaymentDialog } from "../components/PaymentDialogs";
import { Card, Empty, Loadable, PageHeader, Stat, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatDate, formatNumber, formatRupiah, orderNumber } from "../lib/format";
import { isCancelled, ORDER_STATUS, outstanding, PAYMENT_METHODS, PAYMENT_STATUS } from "../lib/orders";
import { useApi } from "../lib/useApi";

const NEXT_STATUS = {
  BARU: { status: "DIPRODUKSI", label: "Mulai produksi" },
  DIPRODUKSI: { status: "SELESAI", label: "Tandai selesai" },
};

function Payment({ payment, onCancel }) {
  const details = [PAYMENT_METHODS[payment.method], formatDate(payment.paidAt), payment.note, payment.voidReason];
  return (
    <div className="item with-actions">
      <span className="item-main">
        <b>{formatRupiah(payment.amount)}</b>
        <small>{details.filter(Boolean).join(" · ")}</small>
      </span>
      {payment.active ? (
        <Tag tone="ok">{payment.type === "PELUNASAN" ? "Pelunasan" : "Uang muka"}</Tag>
      ) : (
        <Tag tone="red">Dibatalkan</Tag>
      )}
      {payment.active && onCancel && (
        <button type="button" className="button small danger" onClick={onCancel}>
          Batalkan
        </button>
      )}
    </div>
  );
}

function OrderActions({ order, onOpen }) {
  const next = NEXT_STATUS[order.status];
  const hasPayment = order.paidAmount > 0;
  return (
    <>
      <div className="row">
        {outstanding(order) > 0 && (
          <button type="button" className="button primary" onClick={() => onOpen({ type: "pay" })}>
            Catat pembayaran
          </button>
        )}
        {next && (
          <button type="button" className="button" onClick={() => onOpen({ type: "status", status: next.status })}>
            {next.label}
          </button>
        )}
        {order.status === "BARU" && (
          <button type="button" className="button" onClick={() => onOpen({ type: "edit" })}>
            Ubah pesanan
          </button>
        )}
        <a className="button" href="#pesanan">
          Semua pesanan
        </a>
        {next && !hasPayment && (
          <button
            type="button"
            className="button danger"
            onClick={() => onOpen({ type: "status", status: "DIBATALKAN" })}
          >
            Batalkan pesanan
          </button>
        )}
      </div>
      {next && hasPayment && (
        <small>Pesanan yang sudah dibayar baru bisa dibatalkan setelah Admin membatalkan pembayarannya.</small>
      )}
    </>
  );
}

export default function OrderDetail({ id }) {
  const { isAdmin, notify } = useSession();
  const [dialog, setDialog] = useState(null);
  const request = useApi([`/api/orders/${encodeURIComponent(id)}`]);
  const current = request.data?.[0];

  const close = () => setDialog(null);
  function saved(message) {
    close();
    notify(message);
    request.reload();
  }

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
              <OrderActions order={order} onOpen={setDialog} />
              {dialog?.type === "edit" && (
                <EditOrder
                  order={order}
                  onClose={close}
                  onSaved={() => saved(`Perubahan pesanan ${orderNumber(order.id)} tersimpan.`)}
                />
              )}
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
                    <Payment
                      key={p.id}
                      payment={p}
                      onCancel={isAdmin ? () => setDialog({ type: "cancel-payment", payment: p }) : undefined}
                    />
                  ))}
                  {order.payments.length === 0 && <Empty>Belum ada pembayaran.</Empty>}
                </div>
              </Card>
            </>
          );
        }}
      </Loadable>
      {request.error && (
        <div className="row">
          <a className="button" href="#pesanan">
            Semua pesanan
          </a>
        </div>
      )}
      {dialog?.type === "pay" && <PaymentDialog order={current} onClose={close} onSaved={saved} />}
      {dialog?.type === "cancel-payment" && (
        <CancelPaymentDialog order={current} payment={dialog.payment} onClose={close} onSaved={saved} />
      )}
      {dialog?.type === "status" && (
        <OrderStatusDialog order={current} status={dialog.status} onClose={close} onSaved={saved} />
      )}
    </>
  );
}
