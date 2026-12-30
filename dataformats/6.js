// https://docs.ruuvi.com/communication/bluetooth-advertisements/data-format-6

const LUMINOSITY_MAX_CODE = 254;
const LUMINOSITY_DELTA = Math.log(65536) / LUMINOSITY_MAX_CODE; // log-encoded lux, see data format 6 spec

function toInt16(msb, lsb) {
  const value = (msb << 8) | lsb;
  return value >= 0x8000 ? value - 0x10000 : value;
}

function toUint16(msb, lsb) {
  return (msb << 8) | lsb;
}

function decodeLuminosity(code) {
  return code === 0xff ? null : Math.exp(code * LUMINOSITY_DELTA) - 1;
}

function int2Hex(byte) {
  return ('0' + byte.toString(16).toUpperCase()).slice(-2);
}

module.exports = {
  // buffer includes the 2-byte manufacturer ID prefix, so spec offset N is buffer[N + 2]
  parse: buffer => {
    const flags = buffer[18];
    const temperature = toInt16(buffer[3], buffer[4]);
    const humidity = toUint16(buffer[5], buffer[6]);
    const pressure = toUint16(buffer[7], buffer[8]);
    const pm25 = toUint16(buffer[9], buffer[10]);
    const co2 = toUint16(buffer[11], buffer[12]);
    const voc = (buffer[13] << 1) | ((flags >> 6) & 1); // 9-bit value, LSB stored in flags byte
    const nox = (buffer[14] << 1) | ((flags >> 7) & 1); // 9-bit value, LSB stored in flags byte

    return {
      temperature: temperature === -32768 ? null : temperature * 0.005,
      humidity: humidity === 0xffff ? null : humidity * 0.0025,
      pressure: pressure === 0xffff ? null : pressure + 50000,
      pm25: pm25 === 0xffff ? null : pm25 * 0.1,
      co2: co2 === 0xffff ? null : co2,
      voc: voc === 0x1ff ? null : voc,
      nox: nox === 0x1ff ? null : nox,
      luminosity: decodeLuminosity(buffer[15]),
      measurementSequenceNumber: buffer[17],
      calibrationInProgress: (flags & 0x01) !== 0,
      mac: [buffer[19], buffer[20], buffer[21]].map(int2Hex).join(':') // only the lowest 24 bits of the MAC are carried
    };
  }
};
