export default defineAppConfig({
  pages: [
    'pages/tempering/index',
    'pages/recipes/index',
    'pages/monitor/index',
    'pages/blooming/index',
    'pages/cases/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#6B3E26',
    navigationBarTitleText: 'CocoaTune · 调温专家',
    navigationBarTextStyle: 'white',
    backgroundColor: '#FFF8F0'
  },
  tabBar: {
    color: '#8D6E63',
    selectedColor: '#6B3E26',
    backgroundColor: '#FFFFFF',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/tempering/index',
        text: '调温'
      },
      {
        pagePath: 'pages/recipes/index',
        text: '配方'
      },
      {
        pagePath: 'pages/monitor/index',
        text: '监控'
      },
      {
        pagePath: 'pages/blooming/index',
        text: '起霜'
      },
      {
        pagePath: 'pages/cases/index',
        text: '案例'
      }
    ]
  }
})
