// Utility functions for account status management
export const checkAccountStatus = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    if (user.isBanned) {
      return { status: 'banned', message: 'Account is banned' };
    }
    if (user.isFrozen) {
      return { status: 'frozen', message: 'Account is frozen' };
    }
    if (!user.isActive) {
      return { status: 'inactive', message: 'Account is inactive' };
    }
    
    return { status: 'active', message: 'Account is active' };
  } catch (error) {
    return { status: 'error', message: 'Error checking account status' };
  }
};

export const redirectIfRestricted = (router) => {
  const status = checkAccountStatus();
  const currentRoute = router.currentRoute.value.path;
  
  if (status.status === 'banned' && currentRoute !== '/banned-account') {
    router.push('/banned-account');
    return true;
  }
  
  if (status.status === 'frozen' && !currentRoute.startsWith('/frozen-account') && 
      !currentRoute.includes('/dashboard')) {
    router.push('/frozen-account');
    return true;
  }
  
  if (status.status === 'inactive' && currentRoute !== '/inactive-account') {
    router.push('/inactive-account');
    return true;
  }
  
  return false;
};