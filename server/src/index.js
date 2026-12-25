import { app } from './app.js'
import { config } from './config.js'
import { migrate } from './migrate.js'

await migrate()
if (config.production && config.demoAccounts) console.warn('DEMO_ACCOUNTS is on: anyone can sign in as admin. Turn it off before going public.')
app.listen(config.port, (err) => {
  if (err) throw err
  console.log(`IJAR+ API on http://localhost:${config.port}`)
})
