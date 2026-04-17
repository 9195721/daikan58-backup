<template>
  <view class="container">
    <!-- 状态栏占位 -->
    <view class="status-bar" :style="{ height: statusBarHeight + 'px', background: '#ffffff' }"></view>

    <!-- 顶部导航栏 -->
    <view class="nav-bar" :style="{ height: navBarHeight + 'px', background: '#ffffff' }">
      <view class="nav-content">
        <text class="nav-title">吉林房产网</text>
      </view>
    </view>

    <!-- WebView 容器 -->
    <web-view
      class="webview"
      :src="webUrl"
      @onPageStarted="onPageStarted"
      @onPageFinished="onPageFinished"
      @onError="onError"
      @onMessage="onMessage"
    ></web-view>

    <!-- 加载指示器 -->
    <view class="loading-mask" v-if="loading">
      <view class="loading-box">
        <view class="loading-spinner"></view>
        <text class="loading-text">正在加载...</text>
      </view>
    </view>
  </view>
</template>

<script>
export default {
  data() {
    return {
      // 指向你的网站（生产环境）
      webUrl: 'https://daikan58.cn',
      // webUrl: 'http://193.112.103.10',
      statusBarHeight: 20,
      navBarHeight: 44,
      loading: true,
    };
  },
  onLoad() {
    // 获取状态栏高度
    uni.getSystemInfo({
      success: (res) => {
        this.statusBarHeight = res.statusBarHeight || 20;
      }
    });

    // 监听 WebView 事件
    #ifdef APP-PLUS
    const currentWebview = this.$scope.$getAppWebview();
    currentWebview.setStyle({
      top: this.statusBarHeight + this.navBarHeight,
      bottom: '0px'
    });
    #endif
  },
  onReady() {
    // 下拉刷新
    // #ifdef APP-PLUS
    const pages = getCurrentPages();
    const page = pages[pages.length - 1];
    const currentWebview = page.$getAppWebview();
    currentWebview.setPullDownRefresh({
      support: true,
      style: 'circle'
    });
    // #endif
  },
  onPullDownRefresh() {
    // 下拉刷新 WebView
    // #ifdef APP-PLUS
    const pages = getCurrentPages();
    const page = pages[pages.length - 1];
    const currentWebview = page.$getAppWebview();
    currentWebview.reload();
    setTimeout(() => {
      uni.stopPullDownRefresh();
    }, 1000);
    // #endif
    // #ifndef APP-PLUS
    uni.stopPullDownRefresh();
    // #endif
  },
  methods: {
    onPageStarted(e) {
      console.log('页面开始加载', e.detail);
      this.loading = true;
    },
    onPageFinished(e) {
      console.log('页面加载完成', e.detail);
      this.loading = false;
    },
    onError(e) {
      console.error('WebView错误', e);
      this.loading = false;
      uni.showToast({
        title: '网络异常，请检查网络',
        icon: 'none',
        duration: 3000
      });
    },
    onMessage(e) {
      console.log('收到WebView消息', e.detail);
    }
  }
};
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.status-bar {
  flex-shrink: 0;
  width: 100%;
}

.nav-bar {
  flex-shrink: 0;
  width: 100%;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #e5e5e5;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.nav-content {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.nav-title {
  font-size: 17px;
  font-weight: 600;
  color: #1a1a1a;
  letter-spacing: 2px;
}

.webview {
  flex: 1;
  width: 100%;
}

.loading-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 999;
}

.loading-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e5e5;
  border-top-color: #2563eb;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.loading-text {
  font-size: 14px;
  color: #666666;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
