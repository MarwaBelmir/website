import assert from 'node:assert/strict'
import test from 'node:test'
import { describeFromTemplate, parseRequest } from '../src/assistant.js'

const hoods = ['حي البدر', 'وسط المدينة', 'واكدة', 'بشار الجديد']
const cases = [
  ['شقة F3 مفروشة في بشار أقل من 35000', { type: 'شقة', rooms: 3, furnished: 'yes', daira: 'بشار', maxPrice: 35000 }],
  ['F3 unfurnished apartment under 35,000', { type: 'شقة', rooms: 3, furnished: 'no', maxPrice: 35000 }],
  ['Appartement meublé à Béchar moins de 30 000 DA', { type: 'شقة', furnished: 'yes', daira: 'بشار', maxPrice: 30000 }],
  ['فيلا مساحة فوق 100 متر', { type: 'فيلا', minArea: 100 }],
  ['منزل ٤ غرف بحي البدر', { type: 'منزل', rooms: 4, neighborhood: 'حي البدر' }],
  ['محل ب 3 مليون', { type: 'محل تجاري', maxPrice: 30000 }],
  ['مكتب من 20000 إلى 50000', { type: 'مكتب', minPrice: 20000, maxPrice: 50000 }],
  ['منزل أكثر من 30000', { type: 'منزل', minPrice: 30000 }],
  ['دار في بشار الجديد', { type: 'منزل', neighborhood: 'بشار الجديد' }],
  ['سكن في تاغيت', { daira: 'تاغيت' }],
  ['مرحبا', {}],
]
for (const [message, filters] of cases) test(`understands: ${message}`, () => assert.deepEqual(parseRequest(message, hoods).filters, filters))

test('recognises a price analysis, not a condition', () => {
  assert.equal(parseRequest('تحليل الأسعار في بشار').analysis, true)
  assert.equal(parseRequest('شقة حالة متوسطة').analysis, false)
})
test('the template states only the given facts', () => {
  const shop = describeFromTemplate({ type: 'محل تجاري', daira: 'بشار', neighborhood: 'دبدابة', area: 25, bedrooms: 1, condition: 'جيدة', furnished: false, price: 64000 })
  assert.match(shop, /64 000 دج/); assert.doesNotMatch(shop, /F1|غرف/)
})
