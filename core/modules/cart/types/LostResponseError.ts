import ServerError from 'src/modules/shared/types/server-error'

/** The request was sent, but there is no usable response, so the server can have saved the change */
export default class LostResponseError extends ServerError {
  public constructor (message: string) {
    super(message)

    Object.setPrototypeOf(this, LostResponseError.prototype)
  }
}
