import { useState } from "react";
import { api } from "../api";
import EditOrder from "../components/EditOrder";
import OrderStatusDialog from "../components/OrderStatusDialog";
import { CancelPaymentDialog, PaymentDialog } from "../components/PaymentDialogs";
import { AcceptProofDialog, RejectProofDialog, ViewProofDialog } from "../components/ProofDialogs";
import { Card, Empty, Loadable, PageHeader, Stat, Tag } from "../components/ui";
import { useSession } from "../lib/contexts";
import { formatDate, formatNumber, formatRupiah, orderNumber } from "../lib/format";
import {
  isApproved,
  isCancelled,
  ORDER_STATUS,
  outstanding,
  PAYMENT_LABELS,
  PAYMENT_METHODS,
  paymentState,
  pendingProof,
  PROOF_STATUS,
  rejectedProof,
} from "../lib/orders";
import { ORDER_REFRESH, useApi } from "../lib/useApi";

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

function Proof({ proof, onView }) {
  const status = PROOF_STATUS[proof.status];
  const reviewer = proof.reviewedBy && `diperiksa ${proof.reviewedBy}`;
  return (
    <div className="item with-actions">
      <span className="item-main">
        <b>{formatRupiah(proof.amount)}</b>
        <small>{[formatDate(proof.createdAt), proof.rejectReason, reviewer].filter(Boolean).join(" · ")}</small>
      </span>
      <Tag tone={status.tone}>{status.label}</Tag>
      <button type="button" className="button small" onClick={onView}>
        Lihat bukti
      </button>
    </div>
  );
}

function repaymentMessage(order) {
  const reason = rejectedProof(order)?.rejectReason;
  const opening = reason
    ? `pembayaran pesanan ${orderNumber(order.id)} perlu dikirim ulang karena: ${reason.toLowerCase()}`
    : `pesanan ${orderNumber(order.id)} masih punya sisa tagihan`;
  return (
    `Halo ${order.customerName}, ${opening}. Sisa tagihan ${formatRupiah(order.remainingAmount)}. ` +
    `Buka halaman pemesanan, pilih "Kirim bukti baru", lalu masukkan kode ${order.repaymentCode} ` +
    "dan nomor kontak Anda. Terima kasih."
  );
}

function RepaymentCode({ order }) {
  const { notify } = useSession();

  async function copy() {
    try {
      await navigator.clipboard.writeText(repaymentMessage(order));
      notify("Pesan disalin.");
    } catch {
      notify("Salin gagal. Salin kodenya secara manual.");
    }
  }

  return (
    <Card title="Menunggu pembayaran pelanggan">
      <p>
        Berikan kode ini ke {order.customerName}. Pelanggan membuka halaman pemesanan, memilih <b>Kirim bukti baru</b>,
        lalu memasukkan kode dan nomor kontaknya.
      </p>
      <p className="code">{order.repaymentCode}</p>
      <div className="row">
        <button type="button" className="button primary" onClick={copy}>
          Salin pesan untuk pelanggan
        </button>
        <a className="button" href="#bayar-ulang">
          Lihat halaman pelanggan
        </a>
      </div>
    </Card>
  );
}

function OrderActions({ order, onOpen, onRequestPayment }) {
  const { isAdmin } = useSession();
  const pending = pendingProof(order);
  const canPay = outstanding(order) > 0 && !pending;
  const next = NEXT_STATUS[order.status];
  const hasPayment = order.paidAmount > 0;
  const needsApproval = order.status === "BARU" && !isAdmin && !isApproved(order);
  return (
    <>
      <div className="row">
        {pending && isAdmin && (
          <button type="button" className="button primary" onClick={() => onOpen({ type: "accept", proof: pending })}>
            Periksa bukti
          </button>
        )}
        {canPay && (
          <button type="button" className="button primary" onClick={() => onOpen({ type: "pay" })}>
            Catat pembayaran
          </button>
        )}
        {canPay && !order.repaymentCode && (
          <button type="button" className="button" onClick={onRequestPayment}>
            {rejectedProof(order) ? "Minta bayar ulang" : "Minta pembayaran"}
          </button>
        )}
        {next && !needsApproval && (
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
        {next && !hasPayment && !pending && (
          <button
            type="button"
            className="button danger"
            onClick={() => onOpen({ type: "status", status: "DIBATALKAN" })}
          >
            Batalkan pesanan
          </button>
        )}
      </div>
      {pending && !isAdmin && <small>Bukti bayar dari pelanggan menunggu diperiksa Admin.</small>}
      {needsApproval && (
        <small>
          Produksi bisa dimulai setelah Admin menerima bukti bayar. Untuk pesanan tanpa bukti bayar, minta Admin yang
          memulai.
        </small>
      )}
      {next && hasPayment && (
        <small>Pesanan yang sudah dibayar baru bisa dibatalkan setelah Admin membatalkan pembayarannya.</small>
      )}
    </>
  );
}

export default function OrderDetail({ id }) {
  const { isAdmin, notify } = useSession();
  const [dialog, setDialog] = useState(null);
  const request = useApi([`/api/orders/${encodeURIComponent(id)}`], ORDER_REFRESH);
  const current = request.data?.[0];

  const close = () => setDialog(null);
  function saved(message) {
    close();
    notify(message);
    request.reload();
  }

  async function requestPayment() {
    try {
      await api(`/api/orders/${current.id}/repayment-code`, { method: "POST" });
      saved("Kode pembayaran dibuat.");
    } catch (error) {
      notify(error.message);
    }
  }

  return (
    <>
      <Loadable request={request}>
        {([order]) => {
          const status = ORDER_STATUS[order.status];
          const payment = PAYMENT_LABELS[paymentState(order)];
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
              <OrderActions order={order} onOpen={setDialog} onRequestPayment={requestPayment} />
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
              {order.repaymentCode && outstanding(order) > 0 && !pendingProof(order) && <RepaymentCode order={order} />}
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
              {order.proofs.length > 0 && (
                <Card title="Bukti dari pelanggan">
                  <div>
                    {order.proofs.map((proof) => (
                      <Proof key={proof.id} proof={proof} onView={() => setDialog({ type: "view", proof })} />
                    ))}
                  </div>
                </Card>
              )}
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
      {dialog?.type === "view" && <ViewProofDialog order={current} proof={dialog.proof} onClose={close} />}
      {dialog?.type === "accept" && (
        <AcceptProofDialog
          order={current}
          proof={dialog.proof}
          onReject={() => setDialog({ type: "reject", proof: dialog.proof })}
          onClose={close}
          onSaved={saved}
        />
      )}
      {dialog?.type === "reject" && (
        <RejectProofDialog
          order={current}
          proof={dialog.proof}
          onClose={() => setDialog({ type: "accept", proof: dialog.proof })}
          onSaved={saved}
        />
      )}
      {dialog?.type === "cancel-payment" && (
        <CancelPaymentDialog order={current} payment={dialog.payment} onClose={close} onSaved={saved} />
      )}
      {dialog?.type === "status" && (
        <OrderStatusDialog order={current} status={dialog.status} onClose={close} onSaved={saved} />
      )}
    </>
  );
}
