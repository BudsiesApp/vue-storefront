export interface GiftCardImage {
  id: number,
  title: string,
  gift_card_title?: string,
  image_path: string,
  width: number,
  height: number,
  elements: GiftCardImageElement[],
  render_profile?: string
}

export interface GiftCardImageElement {
  name: string,
  pos_x: number,
  pos_y: number,
  width: number,
  height: number,
  custom_css?: string
}
