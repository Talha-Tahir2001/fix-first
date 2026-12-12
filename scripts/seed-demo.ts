import 'dotenv/config'
import { ensureDemoAnalysis } from '../lib/demo'

const id = await ensureDemoAnalysis()
console.log(`Demo analysis ready: /analysis/${id}/dashboard`)
process.exit(0)
