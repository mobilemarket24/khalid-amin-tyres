import assert from 'node:assert/strict';
import test from 'node:test';
import { ecoContact6Q } from '../src/utils/ecoContact6Q.ts';
import { serviceRating } from '../src/utils/sizeSpecs.ts';

test('EcoContact 6 Q MO ContiSilent labels match one size and one load/speed rating each', () => {
  const small = "continental-ecocontact-6-q-285-40r23-107y-mo-contisilent-fr-2026";
  const wide = "continental-ecocontact-6-q-325-35r23-111y-mo-contisilent-fr-2026";
  for (const [slug, size, load, part, gtin, label, kg, other] of [
    [small,'285/40R23',107,'0313469','4019238089547','1140023','975',wide],
    [wide,'325/35R23',111,'0313496','4019238089462','1138503','1,090',small],
  ]) {
    const actual=ecoContact6Q(slug,size,load,'Y');
    assert.deepEqual([actual.part, actual.gtin13, actual.label, actual.kg], [part,gtin,label,kg]);
    assert.deepEqual([actual.fuel,actual.grip,actual.noise,actual.noiseClass], ['B','A',72,'B']);
    assert.equal(actual.marking, size+' '+load+'Y MO ContiSilent FR');
    assert.equal(actual.other.slug,other);
    assert.equal(serviceRating(load,'Y').kg, Number(kg.replace(',','')));
    assert.equal(ecoContact6Q(slug,size,String(load),'Y').part,part);
    assert.equal(ecoContact6Q(slug,size,load,'(Y)'),undefined);
    assert.equal(ecoContact6Q(slug,size,load+1,'Y'),undefined);
    assert.equal(ecoContact6Q(slug,actual.other.size,load,'Y'),undefined);
    assert.equal(ecoContact6Q(other,size,load,'Y'),undefined);
    assert.equal(ecoContact6Q('other',size,load,'Y'),undefined);
  }
});
