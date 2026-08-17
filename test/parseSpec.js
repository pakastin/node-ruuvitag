const parser = require('../lib/parse');

const createManufacturerData = function () {
  const values = {
    humidity: 58.5,
    temperature: 21.58,
    pressure: 101300,
    accelerationX: 14850,
    accelerationY: -9235,
    accelerationZ: 580,
    battery: 2958
  };
  const manufacturerId = [0x99, 0x04];
  const dataFormat = [0x03];
  const valuesArray = [0x75, 21, 58, 0xc8, 0x64, 0x3a, 0x02, 0xdb, 0xed, 0x02, 0x44, 0x0b, 0x8e];
  return {
    values: values,
    buffer: Buffer.from(manufacturerId.concat(dataFormat).concat(valuesArray))
  };
};

describe('parse.js', () => {
  const data = [0x98, 0x15, 0x00, 0xc0, 0x30];
  const dataBufferFormat2 = Buffer.from([0x02].concat(data));
  const dataBufferFormat4 = Buffer.from([0x04].concat(data).concat([0x3e]));
  const testUrlDataFormat2 = 'ruu.vi/#' + dataBufferFormat2.toString('base64');
  const testUrlDataFormat4 = ('ruu.vi/#' + dataBufferFormat4.toString('base64')).slice(0, 17);
  const dataFormat5 = [0x05, 0x12, 0xFC, 0x53, 0x94, 0xC3, 0x7C, 0x00, 0x04, 0xFF, 0xFC, 0x04, 0x0C, 0xAC, 0x36, 0x42, 0x00, 0xCD, 0xCB, 0xB8, 0x33, 0x4C, 0x88, 0x01];
  const dataFormat6 = [0x06, 0x17, 0x0C, 0x56, 0x68, 0xC7, 0x9E, 0x00, 0x70, 0x00, 0xC9, 0x05, 0x01, 0xD9, 0x00, 0xCD, 0x00, 0x4C, 0x88, 0x4F];

  it('should return error if not a ruuviTag url', done => {
    const result = parser.parseUrl('https://bad.url.com/#foo');
    if (!(result instanceof Error)) {
      return done.fail('Should have got an error');
    }
    expect(result.message).toMatch(/not a ruuvitag url/i);
    done();
  });

  it("should return error if url doesn't contain data", done => {
    const result = parser.parseUrl('https://ruu.vi/foo');
    if (!(result instanceof Error)) {
      return done.fail('Should have got an error');
    }
    expect(result.message).toMatch(/invalid url/i);
    done();
  });

  it('should return error if url contains invalid data', done => {
    const result = parser.parseUrl('https://ruu.vi/#foo');
    if (!(result instanceof Error)) {
      return done.fail('Should have got an error');
    }
    expect(result.message).toMatch(/invalid data/i);
    done();
  });

  it('should return error if data format is unsupported', done => {
    const result = parser.parseUrl('https://ruu.vi/#' + Buffer.from([5, 6, 7, 8, 9, 10]).toString('base64'));
    if (!(result instanceof Error)) {
      return done.fail('Should have got an error');
    }
    expect(result.message).toMatch(/unsupported data format: 5/i);
    done();
  });

  describe('parsing data format 2', () => {
    const result = parser.parseUrl(testUrlDataFormat2);
    it('should parse humidity value', () => {
      expect(result.humidity).toBe(76);
    });
    it('should parse temperature value', () => {
      expect(result.temperature).toBe(21);
    });
    it('should parse pressure value', () => {
      expect(result.pressure).toBe(992);
    });
  });

  describe('parsing data format 3', () => {
    const data = createManufacturerData();
    const testValues = Object.keys(data.values).map(key => key);

    it('should parse all values correctly', () => {
      const result = parser.parseManufacturerData(data.buffer);
      testValues.forEach(key => {
        expect(result[key]).toBe(data.values[key]);
      });
    });
  });

  describe('parsing data format 4', () => {
    const result = parser.parseUrl(testUrlDataFormat4);

    it("shouldn't return error", () => {
      expect(result instanceof Error).toBeFalsy();
    });

    it('should parse humidity value', () => {
      expect(result.humidity).toBe(76);
    });
    it('should parse temperature value', () => {
      expect(result.temperature).toBe(21);
    });
    it('should parse pressure value', () => {
      expect(result.pressure).toBe(992);
    });
    it('should parse eddystoneId', () => {
      expect(result.eddystoneId).toBeTruthy();
    });
  });

  describe('parsing data format 5', () => {
    const result = parser.parseManufacturerData(Buffer.from([0x99, 0x04].concat(dataFormat5)));

    it("shouldn't return error", () => {
      expect(result instanceof Error).toBeFalsy();
    });

    it('should parse temperature value', () => {
      expect(result.temperature).toBe(24.3);
    });

    it('should parse pressure value', () => {
      expect(result.pressure).toBe(100044);
    });

    it('should parse humidity value', () => {
      expect(result.humidity).toBe(53.49);
    });

    it('should parse accelerationX', () => {
      expect(result.accelerationX).toBe(4);
    });

    it('should parse accelerationY', () => {
      expect(result.accelerationY).toBe(-4);
    });

    it('should parse accelerationZ', () => {
      expect(result.accelerationZ).toBe(1036);
    });

    it('should parse txPower', () => {
      expect(result.txPower).toBe(4);
    });

    it('should parse battery', () => {
      expect(result.battery).toBe(2977);
    });

    it('should parse movementCounter', () => {
      expect(result.movementCounter).toBe(66)
    });

    it('should parse measurementSequenceNumber', () => {
      expect(result.measurementSequenceNumber).toBe(205);
    });

    it('should parse MAC address', () => {
      expect(result.mac).toBe('CB:B8:33:4C:88:01');
    });
  });

  describe('parsing data format 6', () => {
    const result = parser.parseManufacturerData(Buffer.from([0x99, 0x04].concat(dataFormat6)));

    it("shouldn't return error", () => {
      expect(result instanceof Error).toBeFalsy();
    });

    it('should parse temperature value', () => {
      expect(result.temperature).toBe(29.5);
    });

    it('should parse humidity value', () => {
      expect(result.humidity).toBeCloseTo(55.3);
    });

    it('should parse pressure value', () => {
      expect(result.pressure).toBe(101102);
    });

    it('should parse pm25 value', () => {
      expect(result.pm25).toBeCloseTo(11.2);
    });

    it('should parse co2 value', () => {
      expect(result.co2).toBe(201);
    });

    it('should parse voc value', () => {
      expect(result.voc).toBe(10);
    });

    it('should parse nox value', () => {
      expect(result.nox).toBe(2);
    });

    it('should parse luminosity value', () => {
      expect(result.luminosity).toBeCloseTo(13026.67, 1);
    });

    it('should parse measurementSequenceNumber', () => {
      expect(result.measurementSequenceNumber).toBe(205);
    });

    it('should parse calibrationInProgress', () => {
      expect(result.calibrationInProgress).toBe(false);
    });

    it('should parse MAC address', () => {
      expect(result.mac).toBe('4C:88:4F');
    });
  });
});
