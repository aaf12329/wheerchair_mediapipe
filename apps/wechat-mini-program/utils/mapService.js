// 腾讯地图服务工具类

const previewLocation = { latitude: 26.64095, longitude: 106.79659 };
const mapService = {
  getCurrentLocation({ success, complete } = {}) {
    const location = { ...previewLocation, speed: 0, accuracy: 0 };
    success?.(location);
    complete?.(location);
  },

  startLocationChangeListening() {},
  stopLocationChangeListening() {},

  getAddressByLocation({ latitude, longitude, success } = {}) {
    success?.({ address: '演示位置', city: '贵阳', latitude, longitude });
  },

  /**
   * 路线规划
   * @param {Object} options 配置选项
   * @param {Object} options.from 起点坐标 {latitude, longitude}
   * @param {Object} options.to 终点坐标 {latitude, longitude}
   * @param {Function} options.success 成功回调
   * @param {Function} options.fail 失败回调
   */
  calculateRoute({ from, to, success, fail } = {}) {
    const radians = degrees => degrees * Math.PI / 180;
    if (!from || !to) {
      fail?.({ errMsg: '缺少起点或终点' });
      return;
    }
    const deltaLat = radians(to.latitude - from.latitude);
    const deltaLon = radians(to.longitude - from.longitude);
    const arc = Math.sin(deltaLat / 2) ** 2 + Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) * Math.sin(deltaLon / 2) ** 2;
    const kilometers = 12742 * Math.asin(Math.min(1, Math.sqrt(arc)));
    const distance = kilometers.toFixed(1);
    const duration = Math.round(kilometers * 15);
    success?.({
      polyline: [{ points: [from, to], color: '#0078D7', width: 6, dottedLine: true }],
      distance, duration, steps: [{ instructions: '直线演示，请勿用于导航', distance, duration }]
    });
  },

  /**
   * 搜索附近地点
   * @param {Object} options 配置选项
   * @param {Number} options.latitude 纬度
   * @param {Number} options.longitude 经度
   * @param {String} options.keyword 搜索关键词
   * @param {Number} options.radius 搜索半径，单位：米，默认1000
   * @param {Function} options.success 成功回调
   * @param {Function} options.fail 失败回调
   */
  searchNearby({ latitude, longitude, keyword, success } = {}) {
    success?.([{ latitude: latitude + 0.002, longitude: longitude + 0.001, title: (keyword || '地点') + '（演示）', address: '演示地点' }]);
  }
};

module.exports = mapService;
