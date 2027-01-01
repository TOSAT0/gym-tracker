import { changePassword, enter, leave, readAccess } from '../server/access.js'
import { connect } from '../server/database.js'

export const GET = () => readAccess(connect())
export const POST = (request: Request) => enter(request, connect())
export const PUT = (request: Request) => changePassword(request, connect())
export const DELETE = (request: Request) => leave(request, connect())
