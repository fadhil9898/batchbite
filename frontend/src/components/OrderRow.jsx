import { formatDate, formatRupiah, orderNumber } from "../lib/format";
import { isCancelled, ORDER_STATUS, PAYMENT_LABELS, paymentState } from "../lib/orders";
import { Avatar, Tag } from "./ui";

export default function OrderRow({ order }) {
  const status = isCancelled(order) ? ORDER_STATUS.DIBATALKAN : PAYMENT_LABELS[paymentState(order)];
  return (
    <a className="item" href={`#pesanan-${order.id}`}>
      <Avatar name={order.customerName} />
      <span className="item-main">
        <b>
          {orderNumber(order.id)} · {order.customerName}
        </b>
        <small>
          {order.periodName}
          {!isCancelled(order) && ` · ${ORDER_STATUS[order.status].label}`}
          <br />
          {formatDate(order.createdAt)}
        </small>
      </span>
      <span className="item-side">
        {formatRupiah(order.totalAmount)}
        <Tag tone={status.tone}>{status.label}</Tag>
      </span>
    </a>
  );
}
