import type { IntegrationMode, Supplier } from "@prisma/client";

/**
 * Contrato de conector de fornecedor (Etapa 2 do plano).
 *
 * Cada método só deve ser implementado de verdade quando o fornecedor
 * oferecer API oficial, autorização e permissão para aquele uso.
 * Sem isso, o método lança IntegrationNotAvailableError — nunca se simula
 * uma operação que não aconteceu.
 */

export class IntegrationNotAvailableError extends Error {
  constructor(operation: string, supplierName: string) {
    super(
      `Operação "${operation}" não disponível para o fornecedor "${supplierName}": ` +
        `sem integração autorizada para este uso.`,
    );
    this.name = "IntegrationNotAvailableError";
  }
}

export interface SupplierProductInfo {
  supplierProductId: string;
  title: string;
  description?: string;
  imageUrl?: string;
  priceCents: number;
  stock?: number | null;
  estimatedDays?: number | null;
}

export interface ShippingQuote {
  priceCents: number;
  estimatedDays: number;
}

export interface SupplierOrderResult {
  supplierOrderId: string;
  status: string;
}

export interface TrackingInfo {
  carrier?: string;
  trackingCode?: string;
  status: string;
}

export interface SupplierAdapter {
  readonly supplierId: number;
  readonly supplierName: string;
  readonly mode: IntegrationMode;

  authenticate(): Promise<void>;
  searchProducts(query: string): Promise<SupplierProductInfo[]>;
  getProduct(supplierProductId: string): Promise<SupplierProductInfo | null>;
  getPrice(supplierProductId: string): Promise<number>;
  getStock(supplierProductId: string): Promise<number | null>;
  calculateShipping(
    supplierProductId: string,
    zip: string,
  ): Promise<ShippingQuote>;
  createOrder(input: {
    supplierProductId: string;
    quantity: number;
    customer: { name: string; email: string; phone?: string };
    address: {
      street: string;
      number: string;
      extra?: string;
      district?: string;
      city: string;
      state: string;
      zip: string;
    };
    idempotencyKey: string;
  }): Promise<SupplierOrderResult>;
  getOrderStatus(supplierOrderId: string): Promise<string>;
  getTracking(supplierOrderId: string): Promise<TrackingInfo | null>;
  cancelOrder(supplierOrderId: string): Promise<void>;
}

/**
 * Adaptador base para fornecedores sem API de compra autorizada
 * (modos AFFILIATE e MANUAL, e ponto de partida dos demais):
 * nenhuma operação externa é executada; as de compra lançam erro claro
 * para o pedido cair na fila de processamento do painel.
 */
export class ManualSupplierAdapter implements SupplierAdapter {
  readonly supplierId: number;
  readonly supplierName: string;
  readonly mode: IntegrationMode;

  constructor(supplier: Pick<Supplier, "id" | "name" | "integrationMode">) {
    this.supplierId = supplier.id;
    this.supplierName = supplier.name;
    this.mode = supplier.integrationMode;
  }

  private unavailable(operation: string): never {
    throw new IntegrationNotAvailableError(operation, this.supplierName);
  }

  async authenticate(): Promise<void> {
    // Sem API externa neste modo: nada a autenticar.
  }

  async searchProducts(): Promise<SupplierProductInfo[]> {
    return this.unavailable("searchProducts");
  }

  async getProduct(): Promise<SupplierProductInfo | null> {
    return this.unavailable("getProduct");
  }

  async getPrice(): Promise<number> {
    return this.unavailable("getPrice");
  }

  async getStock(): Promise<number | null> {
    return this.unavailable("getStock");
  }

  async calculateShipping(): Promise<ShippingQuote> {
    return this.unavailable("calculateShipping");
  }

  async createOrder(): Promise<SupplierOrderResult> {
    return this.unavailable("createOrder");
  }

  async getOrderStatus(): Promise<string> {
    return this.unavailable("getOrderStatus");
  }

  async getTracking(): Promise<TrackingInfo | null> {
    return this.unavailable("getTracking");
  }

  async cancelOrder(): Promise<void> {
    return this.unavailable("cancelOrder");
  }
}

/**
 * Resolve o adaptador de um fornecedor. Na Etapa 5, os modos API_CATALOG e
 * API_FULL ganham conectores reais por fornecedor; até lá, todos usam o
 * adaptador manual/afiliado, que não executa nada externamente.
 */
export function getSupplierAdapter(supplier: Supplier): SupplierAdapter {
  return new ManualSupplierAdapter(supplier);
}
