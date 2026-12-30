const icon = new URL('../../../../build/icon.png', import.meta.url).href

export function LogoMark({ size = 28 }: { size?: number }) {
  return <img src={icon} width={size} height={size} alt="" />
}
