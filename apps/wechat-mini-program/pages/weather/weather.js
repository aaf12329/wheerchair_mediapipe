const previewMap = require('../../utils/mapService');
// pages/weather/weather.js
const app = getApp()

Page({

  /**
   * 页面的初始数据
   */
  data: {
    // 位置信息
    location: {
      city: '贵阳市',
      district: '乌当区'
    },

    // 更新时间
    updateTime: '2023-08-10 15:30',

    // 当前天气信息
    currentWeather: {
      temperature: 23,
      weatherDesc: '多云',
      humidity: 87,
      windPower: '3级',
      weatherIcon: 'cloudy'
    },

    // 天气预警列表
    weatherAlerts: [
      {
        id: 1,
        type: 'rainstorm',
        level: 'orange',
        levelName: '橙色',
        title: '暴雨橙色预警',
        content: '预计未来24小时内，贵阳市多地区将出现累积雨量达50毫米以上的强降水天气，局部地区将有雷电和短时强降水，请注意防范可能引发的山洪、滑坡、泥石流等灾害。',
        publishTime: '2023-08-10 14:20'
      },
      {
        id: 2,
        type: 'thunderstorm',
        level: 'yellow',
        levelName: '黄色',
        title: '雷电黄色预警',
        content: '预计未来6小时内，贵阳市将有雷电活动，可能会造成局部电力、通信等设施受损，请注意防范。',
        publishTime: '2023-08-10 13:45'
      }
    ],

    // 预警历史
    alertHistory: [
      {
        id: 101,
        type: 'fog',
        level: 'yellow',
        title: '大雾黄色预警',
        time: '2023-08-09 07:30',
        status: 'ended'
      },
      {
        id: 102,
        type: 'heatwave',
        level: 'orange',
        title: '高温橙色预警',
        time: '2023-08-08 10:15',
        status: 'ended'
      },
      {
        id: 103,
        type: 'rainstorm',
        level: 'red',
        title: '暴雨红色预警',
        time: '2023-08-05 16:40',
        status: 'ended'
      }
    ],

    // 天气相关影响提示
    weatherImpacts: [
      {
        type: 'travel',
        icon: 'travel',
        title: '出行影响',
        description: '暴雨天气可能导致道路湿滑、视线不佳，建议减速慢行，避免涉水通过积水区域。'
      },
      {
        type: 'health',
        icon: 'health',
        title: '健康影响',
        description: '雷雨天气湿度大，注意保持轮椅干燥，避免电气部件受潮。'
      },
      {
        type: 'safety',
        icon: 'safety',
        title: '安全提示',
        description: '雷电活动期间，请不要在空旷地带或树下停留，尽量避开户外活动。'
      }
    ],

    // 设置信息
    settings: {
      receiveAlerts: true,
      soundAlert: true,
      vibrationAlert: false,
      trafficAlert: true
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function(options) {
    // 获取当前位置
    this.getLocation();

    // 获取实时天气
    this.getWeather();

    // 获取天气预警
    this.getWeatherAlerts();
  },

  /**
   * 获取当前位置
   */
  getLocation: function() {
    previewMap.getCurrentLocation({
      type: 'gcj02',
      success: (res) => {
        // 根据经纬度获取地理位置名称
        this.getLocationName(res.latitude, res.longitude);
      },
      fail: (err) => {
        console.error('获取位置失败', err);
        wx.showToast({
          title: '获取位置失败，请检查定位权限',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 根据经纬度获取地理位置名称
   */
  getLocationName: function(latitude, longitude) {
    // 实际项目中应该调用地图API获取位置信息
    // 这里使用模拟数据
    this.setData({
      location: {
        city: '贵阳市',
        district: '乌当区'
      },
      'currentWeather.locationCoords': {
        latitude: latitude,
        longitude: longitude
      }
    });
  },

  /**
   * 获取实时天气
   */
  getWeather: function() {
    // 实际项目中应该调用天气API获取实时天气
    // 这里使用模拟数据
    const now = new Date();
    const updateTime = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-${now.getDate().toString().padStart(2, '0')} ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    this.setData({
      updateTime: updateTime,
      currentWeather: {
        temperature: 23,
        weatherDesc: '多云',
        humidity: 87,
        windPower: '3级',
        weatherIcon: 'cloudy'
      }
    });
  },

  /**
   * 获取天气预警
   */
  getWeatherAlerts: function() {
    // 实际项目中应该调用天气API获取预警信息
    // 这里使用模拟数据
    // 已在data中初始化
  },

  /**
   * 刷新天气数据
   */
  refreshWeather: function() {
    wx.showLoading({
      title: '正在更新...',
    });

    // 重新获取天气数据
    setTimeout(() => {
      this.getWeather();
      this.getWeatherAlerts();

      wx.hideLoading();
      wx.showToast({
        title: '天气已更新',
        icon: 'success'
      });
    }, 1500);
  },

  /**
   * 显示预警详情
   */
  showAlertDetail: function(e) {
    const alert = e.currentTarget.dataset.alert;

    wx.showModal({
      title: alert.title,
      content: alert.content,
      showCancel: false
    });
  },

  /**
   * 显示历史预警详情
   */
  showHistoryDetail: function(e) {
    const history = e.currentTarget.dataset.history;

    wx.showModal({
      title: history.title,
      content: `发布时间: ${history.time}\n预警等级: ${history.level === 'red' ? '红色' : history.level === 'orange' ? '橙色' : history.level === 'yellow' ? '黄色' : '蓝色'}\n状态: ${history.status === 'active' ? '生效中' : '已结束'}`,
      showCancel: false
    });
  },

  /**
   * 切换设置项
   */
  toggleSetting: function(e) {
    const setting = e.currentTarget.dataset.setting;
    const value = e.detail.value;

    this.setData({
      [`settings.${setting}`]: value
    });


    // 如果关闭了接收预警通知，其他提醒方式也应该禁用
    if (setting === 'receiveAlerts' && !value) {
      this.setData({
        'settings.soundAlert': false,
        'settings.vibrationAlert': false
      });
    }
    wx.setStorageSync('weatherSettings', this.data.settings);
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function() {
    const settings = wx.getStorageSync('weatherSettings');
    if (settings) this.setData({ settings });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function() {
    return {
      title: '天气预警 - 智能轮椅助手',
      path: '/pages/weather/weather'
    };
  }
})
