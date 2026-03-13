import QRCode from 'qrcode'

export async function generateQRCodeDataURL(tableNumber: number, baseUrl: string): Promise<string> {
  const tableStr = String(tableNumber).padStart(2, '0')
  const url = `${baseUrl}/menu/${tableStr}`
  return QRCode.toDataURL(url, {
    width: 300,
    margin: 2,
    color: { dark: '#000000', light: '#ffffff' },
  })
}
