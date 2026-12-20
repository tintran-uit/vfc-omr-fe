const PublicRoutes = {
  path: '/auth',
  component: () => import('@/layouts/blank/BlankLayout.vue'),
  meta: {
    requiresAuth: false
  },
  children: [
    {
      name: 'Login',
      path: 'login',
      component: () => import('@/views/authentication/LoginPage.vue'),
      meta: { title: 'pageTitle.login' }
    },
    {
      name: 'ForgotPassword',
      path: '/forgot-password',
      component: () => import('@/views/authentication/ForgotPasswordPage.vue'),
      meta: { title: 'pageTitle.forgotPassword' }
    },
    // {
    //   name: 'Check Mail',
    //   path: '/check-mail',
    //   component: () => import('@/views/authentication/auth1/CheckMail1.vue')
    // },
    {
      name: 'ResetPassword',
      path: '/reset-password',
      component: () => import('@/views/authentication/ResetPasswordPage.vue'),
      meta: { title: 'pageTitle.resetPassword' }
    },
    {
      name: 'Consent',
      path: 'consent',
      component: () => import('@/views/authentication/ConsentPage.vue'),
      meta: { title: 'pageTitle.consent' }
    },
    // {
    //   name: 'Under Construction',
    //   path: '/construction',
    //   component: () => import('@/views/pages/underconstruction/UnderConstruction.vue')
    // },
    // {
    //   name: 'Error 404',
    //   path: '/error',
    //   component: () => import('@/views/pages/maintenance/error/Error404Page.vue')
    // },
    // {
    //   name: 'Error 500',
    //   path: '/error500',
    //   component: () => import('@/views/pages/maintenance/error/Error500Page.vue')
    // }
  ]
};

export default PublicRoutes;
