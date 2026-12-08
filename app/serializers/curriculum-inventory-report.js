import { jsonApiUtcNormalizeDate, jsonApiUtcSerializeDate } from '../utils/json-api-utc-date';
import ApplicationSerializer from './application';

export default class CurriculumInventoryReportSerializer extends ApplicationSerializer {
  serialize(snapshot, options) {
    const json = super.serialize(snapshot, options);
    jsonApiUtcSerializeDate(json, 'startDate');
    jsonApiUtcSerializeDate(json, 'endDate');
    delete json.data.attributes.absoluteFileUri;
    return json;
  }
  normalize(modelClass, resourceHash, prop) {
    jsonApiUtcNormalizeDate(resourceHash, 'startDate');
    jsonApiUtcNormalizeDate(resourceHash, 'endDate');
    return super.normalize(modelClass, resourceHash, prop);
  }
}
