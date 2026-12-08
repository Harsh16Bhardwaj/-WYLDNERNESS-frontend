import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootLayout } from './layouts/RootLayout';
import { AuthLayout } from './layouts/AuthLayout';
import { GuestRoute, ProtectedRoute } from './features/auth/AuthGuard';
import { lazy } from 'react';
import { HelpPage } from './pages/HelpPage';
import { HomePage } from './pages/HomePage';
import { PageState } from './components/PageState';
import { AccountLayout } from './layouts/AccountLayout';

const AuthPage = lazy(() =>
  import('./pages/auth/AuthPage').then((module) => ({ default: module.AuthPage })),
);
const ProfilePage = lazy(() =>
  import('./pages/account/ProfilePage').then((module) => ({ default: module.ProfilePage })),
);
const RecoveryPage = lazy(() =>
  import('./pages/auth/RecoveryPage').then((module) => ({ default: module.RecoveryPage })),
);
const ExplorerPage = lazy(() =>
  import('./pages/auth/ExplorerPage').then((module) => ({ default: module.ExplorerPage })),
);

const ShopPage = lazy(() =>
  import('./pages/shop/ShopPage').then((module) => ({ default: module.ShopPage })),
);
const ProductPage = lazy(() =>
  import('./pages/shop/ProductPage').then((module) => ({ default: module.ProductPage })),
);
const CartPage = lazy(() =>
  import('./pages/checkout/CartPage').then((module) => ({ default: module.CartPage })),
);
const CheckoutPage = lazy(() =>
  import('./pages/checkout/CheckoutPage').then((module) => ({ default: module.CheckoutPage })),
);
const AddressesPage = lazy(() =>
  import('./pages/account/AddressesPage').then((module) => ({ default: module.AddressesPage })),
);
const OrdersPage = lazy(() =>
  import('./pages/account/OrdersPage').then((module) => ({ default: module.OrdersPage })),
);
const OrderPage = lazy(() =>
  import('./pages/account/OrdersPage').then((module) => ({ default: module.OrderPage })),
);
const TrackingPage = lazy(() =>
  import('./pages/account/TrackingPage').then((module) => ({ default: module.TrackingPage })),
);
const ChecklistPage = lazy(() =>
  import('./pages/treks/ChecklistPage').then((module) => ({ default: module.ChecklistPage })),
);

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: (
      <PageState
        title="Something went off trail"
        message="Please reload the page and try again."
      />
    ),
    children: [
      {
        path: '/checklist',
        element: <ChecklistPage />,
      },
      {
        path: '/cart',
        element: <CartPage />,
      },
      {
        path: '/',
        element: <HomePage />,
      },
      {
        path: '/shop',
        element: <ShopPage />,
      },
      {
        path: '/shop/:group',
        element: <ShopPage />,
      },
      {
        path: '/shop/:group/:category',
        element: <ShopPage />,
      },
      {
        path: '/product/:slug',
        element: <ProductPage />,
      },
      {
        path: '/help',
        element: <HelpPage />,
      },
      {
        element: <GuestRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              {
                path: '/login',
                element: <AuthPage key="login" mode="login" />,
              },
              {
                path: '/register',
                element: <AuthPage key="register" mode="register" />,
              },
              {
                path: '/forgot-password',
                element: <RecoveryPage key="forgot" />,
              },
              {
                path: '/reset-password',
                element: <RecoveryPage key="reset" reset />,
              },
            ],
          },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: '/checkout',
            element: <CheckoutPage />,
          },
          {
            path: '/order-success/:orderId',
            element: <OrderPage success />,
          },
          {
            path: '/track/:trackingId',
            element: <TrackingPage />,
          },
          {
            path: '/profile',
            element: <Navigate to="/account/profile" replace />,
          },
          {
            element: <AccountLayout />,
            children: [
              {
                path: '/account/orders',
                element: <OrdersPage />,
              },
              {
                path: '/account/orders/:orderId',
                element: <OrderPage />,
              },
              {
                path: '/account/addresses',
                element: <AddressesPage />,
              },
              {
                path: '/account/profile',
                element: <ProfilePage />,
              },
              {
                path: '/account/preferences',
                element: <ExplorerPage key="preferences" edit />,
              },
            ],
          },
          {
            path: '/onboarding',
            element: <ExplorerPage key="onboarding" />,
          },
        ],
      },
      {
        path: '*',
        element: (
          <PageState
            title="A little off the trail."
            message="We couldn’t find that page. Let’s head back."
          />
        ),
      },
    ],
  },
]);
