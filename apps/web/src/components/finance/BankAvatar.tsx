import type { BankLogo } from '@gastos/shared'

// DESIGN_SYSTEM § Logos de bancos: logo solto, sem contorno nem respiro, nunca recolorido. Cópias locais
// em public/bancos/ (CSP img-src 'self'). Sem logo escolhido, monograma — nunca inventa qual banco é.
const LOGO_SRC: Record<BankLogo, string> = {
  nubank: '/bancos/nubank.svg',
  'banco-do-brasil': '/bancos/banco-do-brasil.svg',
  picpay: '/bancos/picpay.svg',
  infinitepay: '/bancos/infinitepay.svg',
}

export const BANK_LOGO_LABEL: Record<BankLogo, string> = {
  nubank: 'Nubank',
  'banco-do-brasil': 'Banco do Brasil',
  picpay: 'PicPay',
  infinitepay: 'InfinitePay',
}

export function BankAvatar({
  bankLogo,
  fallbackInitial,
  size,
}: {
  bankLogo: BankLogo | null
  fallbackInitial: string
  size: number
}) {
  if (bankLogo) {
    const logoSize = Math.round(size * 0.8)
    return (
      <span className="flex flex-shrink-0 items-center justify-center" style={{ width: size, height: size }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- SVG local, sem otimização de imagem envolvida */}
        <img src={LOGO_SRC[bankLogo]} alt={BANK_LOGO_LABEL[bankLogo]} width={logoSize} height={logoSize} />
      </span>
    )
  }

  return (
    <span
      className="flex flex-shrink-0 items-center justify-center rounded-full bg-surface font-bold text-ink"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
    >
      {fallbackInitial}
    </span>
  )
}
