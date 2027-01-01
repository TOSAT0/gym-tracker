import { connect } from '../server/database.js'
import { readRecords, writeRecords } from '../server/records.js'

export const GET = (request: Request) => readRecords(request, connect())
export const POST = (request: Request) => writeRecords(request, connect())
