import { Card, Empty, Loadable, Tag } from "../../components/ui";
import { formatDate, formatRupiah, orderNumber } from "../../lib/format";
import { isCancelled, ORDER_STATUS, PAYMENT_LABELS, paymentState } from "../../lib/orders";
import { ORDER_REFRESH, useApi } from "../../lib/useApi";
import { CustomerPage } from "./parts";

function MyOrderRow({ order }) {
  const payment = PAYMENT_LABELS[paymentState(order)];
  const status = ORDER_STATUS[order.status];
  return (
    <a className="item" href={`#pesananku-${order.id}`}>
      <span className="item-main">
        <b>{orderNumber(order.id)}</b>
        <small>
          {order.items.map((item) => `${item.productName} x${item.quantity}`).join(", ")}
          <br />
          {order.periodName} · {formatDate(order.createdAt)}
          {isCancelled(order) && (
            <>
              <br />
              Pesanan dibatalkan, tidak perlu dibayar.
            </>
          )}
        </small>
      </span>
      <span className="item-side">
        {formatRupiah(order.totalAmount)}
        <Tag tone={status.tone}>{status.label}</Tag>
        {!isCancelled(order) && <Tag tone={payment.tone}>{payment.label}</Tag>}
      </span>
    </a>
  );
}

export default function MyOrders() {
  const request = useApi(["/api/me/orders"], ORDER_REFRESH);

  return (
    <CustomerPage title="Pesanan saya" subtitle="Status pesanan dan pembayaran Anda">
      <a className="button primary" href="#form">
        Pesan cireng
      </a>
      <Loadable request={request}>
        {([list]) => (
          <Card>
            <div>
              {list.map(({ order }) => (
                <MyOrderRow key={order.id} order={order} />
              ))}
              {list.length === 0 && <Empty>Belum ada pesanan.</Empty>}
            </div>
          </Card>
        )}
      </Loadable>
    </CustomerPage>
  );
}
