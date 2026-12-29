import ServerError from 'src/modules/shared/types/server-error'

/** The server no longer has the changed line, and the pulled cart does not have it either */
export default class MissingLineError extends ServerError {
  public constructor (message: string) {
    super(message)

    Object.setPrototypeOf(this, MissingLineError.prototype)
  }
}
