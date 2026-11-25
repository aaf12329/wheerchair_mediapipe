const app = getApp()
const mapService = require('../../utils/mapService')

Page({
  data: {
    latitude: 26.6343,  // 默认位置：贵州师范学院
    longitude: 106.6711,
    scale: 14,
    markers: [{
      id: 1,
      latitude: 26.64095,
      longitude: 106.79659,
      title: '贵州师范学院',
      iconPath: '/images/wheelchair.png',
      width: 40,
      height: 40
    }],
    circles: [{
      latitude: 26.64095,
      longitude: 106.79659,
      color: '#FF0000DD',
      fillColor: '#7cb5ec88',
      radius: 100,
      strokeWidth: 2
    }],
    locationName: '贵州师范学院',
    showLocation: true,
    status: 'normal',
    batteryPercentage: 76, // 固定电量为76%
    batteryStatus: 'normal',
    currentSpeed: '0.0',
    speedLimit: 5.0,
    estimatedRange: '26.6公里', // 76%电量对应的续航里程
    fullRangeKm: 35, // 满电续航里程（公里）
    address: '贵州省贵阳市乌当区高新路115号',
    lastUpdate: '2023-08-05 15:30',
    lowBatteryThreshold: 20,
    mapContext: null,
    batteryColor: '#07c160',
    polyline: [],
    totalDistance: 0,
    temperature: '25°C',
    humidity: '65%',
    weatherIcon: 'images/weather.png',
    weatherDesc: '晴朗',
    connectStatus: 'connected',
    connectedTime: '00:45:30',
    remoteControlEnabled: false,
    batteryAlertShown: false,
    weather: {
      temperature: '25°C',
      condition: '晴',
      humidity: '65%',
      wind: '东风3级'
    }
  },

  onLoad: function() {
    this.loadWheelchairInfo();
    this.getLocationInfo();
    this.startTimerCount();

    // 初始化固定电量
    this.setFixedBatteryStatus();

    // 监听轮椅连接状态变化
    getApp().watchWheelchairConnection((wheelchairInfo) => {
      this.setData({
        connectStatus: wheelchairInfo.connectionStatus
      });
    });
  },

  // 获取位置信息
  getLocationInfo: function() {
    mapService.getCurrentLocation({
      success: (res) => {
        const { latitude, longitude } = res;

        this.setData({
          latitude,
          longitude,
          markers: [{
            id: 1,
            latitude,
            longitude,
            title: this.data.locationName,
            iconPath: '/images/wheelchair.png',
            width: 40,
            height: 40
          }],
          circles: [{
            latitude,
            longitude,
            color: '#FF0000DD',
            fillColor: '#7cb5ec88',
            radius: 100,
            strokeWidth: 2
          }]
        });

        // 获取地址信息
        mapService.getAddressByLocation({
          latitude,
          longitude,
          success: (addressInfo) => {
            this.setData({
              address: addressInfo.address,
              locationName: addressInfo.district
            });
          }
        });
      }
    });
  },

  // 地图控制方法
  zoomIn: function() {
    const newScale = Math.min(20, this.data.scale + 1);
    this.setData({ scale: newScale });
  },

  zoomOut: function() {
    const newScale = Math.max(5, this.data.scale - 1);
    this.setData({ scale: newScale });
  },

  moveToLocation: function() {
    if (this.data.mapContext) {
      this.data.mapContext.moveToLocation();
    }
  },

  // 设置固定的电量值并计算相应续航
  setFixedBatteryStatus: function() {
    // 固定电量为76%
    const batteryPercentage = 76;
    const batteryStatus = batteryPercentage <= this.data.lowBatteryThreshold ? 'low' : 'normal';

    // 根据76%电量计算续航里程
    const estimatedRange = (this.data.fullRangeKm * batteryPercentage / 100).toFixed(1) + '公里';

    this.setData({
      batteryPercentage: batteryPercentage,
      batteryStatus: batteryStatus,
      estimatedRange: estimatedRange
    });

    if (!getApp().globalData.wheelchairInfo) {
      getApp().globalData.wheelchairInfo = {};
    }

    getApp().globalData.wheelchairInfo.batteryPercentage = batteryPercentage;
    getApp().globalData.wheelchairInfo.estimatedRange = estimatedRange;
    getApp().globalData.wheelchairInfo.status = batteryPercentage <= this.data.lowBatteryThreshold ? 'LOW_BATTERY' : 'ONLINE';

    this.updateBatteryColor();
    this.updateLastUpdateTime();
  },

  onReady: function() {
    this.setData({
      mapContext: wx.createMapContext('wheelchairMap', this)
    });
    this.updateBatteryColor();
  },

  onShow: function() {
    if (this.data.isTracking) {
      this.moveToLocation();
    }
    this.checkConnectionStatus();
  },

  onUnload: function() {
    // 清除定时器
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null;
    }
    if (this.connectionTimer) {
      clearInterval(this.connectionTimer);
      this.connectionTimer = null;
    }
    if (this.timeCountTimer) {
      clearInterval(this.timeCountTimer);
      this.timeCountTimer = null;
    }

    // 停止位置监听
    mapService.stopLocationChangeListening();
  },

  loadWheelchairInfo: function() {
    const that = this;
    wx.showLoading({
      title: '加载中',
    });

    setTimeout(function() {
      wx.hideLoading();

      that.setFixedBatteryStatus();
    }, 1000);
  },

  updateBatteryStatus: function() {
    // 仅更新颜色和时间，保持电量不变
    this.updateBatteryColor();
    this.updateLastUpdateTime();
  },

  updateBatteryColor: function() {
    let color = '';
    if (this.data.batteryStatus === 'low') {
      color = '#ff4d4f';  // 红色
    } else if (this.data.batteryStatus === 'normal') {
      color = '#52c41a';  // 绿色
    } else {
      color = '#1890ff';  // 蓝色
    }

    this.setData({
      batteryColor: color
    });
  },

  updateLastUpdateTime: function() {
    const now = new Date();
    const formattedDate = now.getFullYear() + '-' +
                         ((now.getMonth() + 1) < 10 ? '0' : '') + (now.getMonth() + 1) + '-' +
                         (now.getDate() < 10 ? '0' : '') + now.getDate();
    const formattedTime = (now.getHours() < 10 ? '0' : '') + now.getHours() + ':' +
                         (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();

    this.setData({
      lastUpdate: formattedDate + ' ' + formattedTime
    });
  },

  startLocationTracking: function() {
    // 清除可能存在的定时器
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null;
    }

    // 首次获取位置
    this.getCurrentLocation();

    // 启动位置变化监听
    mapService.startLocationChangeListening();

    // 使用较低频率的定时器更新UI，而不是每次都请求位置
    this.locationTimer = setInterval(() => {
      // 只更新UI，实际位置由mapService通过wx.onLocationChange获取
      this.updateLocationUI();
    }, 3000); // 每3秒更新一次UI
  },

  // 获取当前位置
  getCurrentLocation: function() {
    mapService.getCurrentLocation({
      success: (res) => {
        const { latitude, longitude } = res;

        // 保存前一个位置
        const prevLocation = {
          latitude: this.data.latitude,
          longitude: this.data.longitude,
          timestamp: new Date().getTime()
        };

        this.setData({
          latitude: latitude,
          longitude: longitude,
          prevLocation: prevLocation,
          'markers[0].latitude': latitude,
          'markers[0].longitude': longitude,
          'circles[0].latitude': latitude,
          'circles[0].longitude': longitude
        });

        this.updateLocationUI();
        this.getAddressByLocation(latitude, longitude);

        // 计算实时速度
        this.calculateSpeed(res);
      },
      fail: (err) => {
        console.error('获取位置失败', err);
      }
    });
  },

  // 更新位置UI
  updateLocationUI: function() {
    if (!this.data.isTracking) return;

    // 更新地图中心点
    if (this.data.mapContext) {
      this.data.mapContext.moveToLocation({
        latitude: this.data.latitude,
        longitude: this.data.longitude
      });
    }

    // 如果正在记录路线，则更新轨迹
    if (this.data.isRecordingRoute) {
      this.updateRoute();
    }
  },

  // 计算实时速度
  calculateSpeed: function(locationData) {
    const currentTime = new Date().getTime();
    const prevLocation = this.data.prevLocation;

    if (prevLocation && this.data.lastSpeedUpdateTime) {
      // 计算两点之间的距离（米）
      const distance = this.getDistance(
        prevLocation.latitude,
        prevLocation.longitude,
        locationData.latitude,
        locationData.longitude
      );

      // 计算时间差（秒）
      const timeDiff = (currentTime - this.data.lastSpeedUpdateTime) / 1000;

      if (timeDiff > 0) {
        // 计算速度（米/秒 -> 千米/小时）
        const speedMps = distance / timeDiff;
        const speedKmh = (speedMps * 3.6).toFixed(1);

        // 更新UI
        this.setData({
          currentSpeed: speedKmh
        });

        // 更新总里程和续航里程
        if (distance > 0) {
          this.updateTotalDistanceAndRange(distance);
        }
      }
    }

    // 更新时间戳用于下次计算
    this.setData({
      lastSpeedUpdateTime: currentTime
    });
  },

  // 更新总里程和续航里程
  updateTotalDistanceAndRange: function(distanceInMeters) {
    // 增加总行驶距离
    const totalDistance = this.data.totalDistance + distanceInMeters;

    // 更新电量（模拟耗电）- 根据行驶距离减少电量
    // 假设：满电行驶35公里
    const fullRangeMeters = this.data.fullRangeKm * 1000;
    const batteryUsage = (distanceInMeters / fullRangeMeters) * 100;

    // 固定电量为76%，实际项目中应该动态计算
    // 为确保固定电量为76%，这里不做电量变化
    // const batteryPercentage = Math.max(0, this.data.batteryPercentage - batteryUsage);
    const batteryPercentage = 76; // 固定电量

    // 计算剩余续航里程
    const estimatedRangeKm = (this.data.fullRangeKm * batteryPercentage / 100).toFixed(1);

    // 更新UI
    this.setData({
      totalDistance: totalDistance,
      batteryPercentage: batteryPercentage,
      estimatedRange: estimatedRangeKm + '公里'
    });

    // 更新电池状态显示
    this.updateBatteryStatus();
  },

  // 计算两点间距离（米）
  getDistance: function(lat1, lng1, lat2, lng2) {
    const R = 6371000; // 地球半径（米）
    const dLat = this.deg2rad(lat2 - lat1);
    const dLng = this.deg2rad(lng2 - lng1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
  },

  // 角度转弧度
  deg2rad: function(deg) {
    return deg * (Math.PI/180);
  },

  // 更新轮椅运行信息
  updateWheelchairRunningInfo: function() {
    // 根据位置变化计算速度
    const now = new Date();
    const currentLocation = {
      latitude: this.data.latitude,
      longitude: this.data.longitude,
      timestamp: now.getTime()
    };

    // 初始化
    if (!this.data.prevLocation) {
      this.setData({
        prevLocation: currentLocation,
        lastSpeedUpdateTime: now.getTime()
      });
      return;
    }

    // 计算时间差（秒）
    const timeDiff = (now.getTime() - this.data.prevLocation.timestamp) / 1000;

    // 如果时间差小于1秒，不更新速度
    if (timeDiff < 1) {
      return;
    }

    // 计算距离差（米）
    const distance = this.calculateDistance(
      this.data.prevLocation.latitude,
      this.data.prevLocation.longitude,
      currentLocation.latitude,
      currentLocation.longitude
    ) * 1000; // 转换为米

    // 计算速度（千米/小时）
    let speed = 0;
    if (timeDiff > 0) {
      // 距离/时间得到 m/s，再转换为 km/h
      speed = (distance / timeDiff) * 3.6;

      // 限制速度在合理范围内
      speed = Math.min(speed, this.data.speedLimit);

      // 向上取整到一位小数
      speed = Math.min(Math.max(parseFloat(speed.toFixed(1)), 0), this.data.speedLimit);
    }

    // 更新速度
    this.setData({
      currentSpeed: speed.toString(),
      prevLocation: currentLocation,
      lastSpeedUpdateTime: now.getTime()
    });

    // 更新全局数据
    if (app.globalData.wheelchairInfo) {
      app.globalData.wheelchairInfo.currentSpeed = speed.toString();
    }
  },

  // 更新电池信息
  updateBatteryInfo: function() {
    // 固定电量为76%，不进行任何改变
    // 这里不修改电池电量
  },

  // 获取地址信息
  getAddressByLocation: function(latitude, longitude) {
    mapService.getAddressByLocation({
      latitude: latitude,
      longitude: longitude,
      success: (addressInfo) => {
        // 更新页面数据
        this.setData({
          locationName: addressInfo.district,
          address: addressInfo.address
        });
      },
      fail: (err) => {
        console.error('获取地址信息失败', err);
      }
    });
  },

  // 获取天气信息
  checkConnectionStatus: function() {
    const that = this;
    // 移除连接状态检查功能，保持连接状态始终为"已连接"
    this.setData({
      connectStatus: 'connected'
    });

    // 更新全局连接状态
    getApp().updateWheelchairStatus('connected');
  },

  startTimerCount: function() {
    let seconds = 0;
    const that = this;

    this.timeCountTimer = setInterval(() => {
      seconds++;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      const timeString =
        (hours < 10 ? '0' + hours : hours) + ':' +
        (minutes < 10 ? '0' + minutes : minutes) + ':' +
        (secs < 10 ? '0' + secs : secs);

      that.setData({
        connectedTime: timeString
      });
    }, 1000);
  },

  toggleTracking: function() {
    const isTracking = !this.data.isTracking;
    this.setData({
      isTracking: isTracking
    });

    if (isTracking) {
      this.moveToLocation();
      wx.showToast({
        title: '已开启位置跟踪',
        icon: 'success',
        duration: 1500
      });
    } else {
      wx.showToast({
        title: '已关闭位置跟踪',
        icon: 'none',
        duration: 1500
      });
    }
  },

  onSpeedChange: function(e) {
    this.setData({
      speedLimit: e.detail.value
    });

    this.sendSpeedLimitToServer();
  },

  emergencyCall: function() {
    wx.switchTab({ url: '/pages/emergency/emergency' });
  },

  onLocationClick: function() {
    wx.setClipboardData({
      data: this.data.address,
      success: function() {
        wx.showToast({
          title: '地址已复制',
          icon: 'success',
          duration: 1500
        });
      }
    });
  },

  onSpeedLimitClick: function() {
    wx.showActionSheet({
      itemList: ['慢速模式 (3km/h)', '中速模式 (5km/h)', '快速模式 (7km/h)'],
      success: (res) => {
        switch(res.tapIndex) {
          case 0:
            this.setData({ speedLimit: 3 });
            break;
          case 1:
            this.setData({ speedLimit: 5 });
            break;
          case 2:
            this.setData({ speedLimit: 7 });
            break;
        }

        this.sendSpeedLimitToServer();
      }
    });
  },

  sendSpeedLimitToServer: function() {
    wx.showLoading({
      title: '设置中',
    });

    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '速度限制已更新',
        icon: 'success',
        duration: 1500
      });
    }, 1000);
  },

  addPositionToHistory: function(lat, lon) {
    const historyPositions = this.data.historyPositions;

    historyPositions.push({
      latitude: lat,
      longitude: lon,
      timestamp: new Date().getTime()
    });

    let totalDistance = this.data.totalDistance;
    if (historyPositions.length > 1) {
      const lastPos = historyPositions[historyPositions.length - 2];
      totalDistance += this.calculateDistance(
        lastPos.latitude, lastPos.longitude,
        lat, lon
      );
    }

    const points = historyPositions.map(pos => ({
      latitude: pos.latitude,
      longitude: pos.longitude
    }));

    const polyline = [{
      points: points,
      color: '#0078D7',
      width: 4,
      dottedLine: false
    }];

    this.setData({
      historyPositions: historyPositions,
      polyline: polyline,
      totalDistance: totalDistance
    });
  },

  calculateDistance: function(lat1, lon1, lat2, lon2) {
    const R = 6371; // 地球半径（千米）
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c; // 距离（千米）
    return distance;
  },

  deg2rad: function(deg) {
    return deg * (Math.PI/180);
  },

  toggleRouteRecording: function() {
    const isRecording = !this.data.isRecordingRoute;

    if (isRecording && this.data.historyPositions.length === 0) {
      const historyPositions = [{
        latitude: this.data.latitude,
        longitude: this.data.longitude,
        timestamp: new Date().getTime()
      }];

      this.setData({
        historyPositions: historyPositions,
        totalDistance: 0
      });
    }

    this.setData({
      isRecordingRoute: isRecording
    });

    wx.showToast({
      title: isRecording ? '已开始记录路线' : '已停止记录路线',
      icon: 'success',
      duration: 1500
    });
  },

  clearRouteHistory: function() {
    wx.showModal({
      title: '清除路线',
      content: '确定要清除已记录的路线吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({
            historyPositions: [],
            polyline: [],
            totalDistance: 0,
            isRecordingRoute: false
          });

          wx.showToast({
            title: '路线已清除',
            icon: 'success',
            duration: 1500
          });
        }
      }
    });
  },

  saveRoute: function() {
    if (this.data.historyPositions.length < 2) {
      wx.showToast({
        title: '路线点数不足，无法保存',
        icon: 'none',
        duration: 1500
      });
      return;
    }

    wx.showLoading({
      title: '正在保存...',
    });

    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '路线已保存',
        icon: 'success',
        duration: 1500
      });

      this.setData({
        isRecordingRoute: false
      });
    }, 1500);
  }
})
