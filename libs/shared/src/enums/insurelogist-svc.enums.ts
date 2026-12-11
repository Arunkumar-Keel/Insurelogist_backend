export enum ContactType {
  email = 'email',
  phone = 'phone',
  mobile = 'mobile',
  alternate_mobile = 'alternate_mobile',
  fax = 'fax',
  whatsapp = 'whatsapp',
  website = 'website',
  other = 'other',
}

export enum RcDataSource {
  SUREPASS = 'SUREPASS',
}

export enum MmvAliasSource {
  VAHAN = 'VAHAN',
  AZLOGICS = 'AZLOGICS',
  SYSTEM = 'SYSTEM',
}

export enum PaymentStatus {
  INITIATED = 'INITIATED',
  PENDING = 'PENDING',
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  CANCELLED = 'CANCELLED',
}

export enum PaymentGateway {
  EXTERNAL = 'EXTERNAL',
  INTERNAL = 'INTERNAL',
  PHONEPE = 'PHONEPE',
  RAZORPAY = 'RAZORPAY',
  CASHFREE = 'CASHFREE',
  GHI = 'GHI',
}

export enum PaymentMode {
  UPI = 'UPI',
  NET_BANKING = 'NET_BANKING',
  CREDIT_CARD = 'CREDIT_CARD',
  DEBIT_CARD = 'DEBIT_CARD',
  WALLET = 'WALLET',
  EMI = 'EMI',
  NEFT_RTGS = 'NEFT_RTGS',
  CASH = 'CASH',
  CHEQUE = 'CHEQUE',
}
