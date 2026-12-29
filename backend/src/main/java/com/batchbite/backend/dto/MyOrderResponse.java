package com.batchbite.backend.dto;

import java.util.List;

public record MyOrderResponse(OrderResponse order, List<ProofResponse> proofs) {
}
