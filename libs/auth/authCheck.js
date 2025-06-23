
export const isAuthenticated = (roles) => {    
    
    return (req, res, next) => {
      if (req.isAuthenticated()) {        
        if (roles.includes(req.user.role)) {                      
                            
          return next();                
        } else {
          return res.status(403).json({ Authenticated: true, message: 'Forbidden' });
        }
      } else {        
        return res.status(401).json({ Authenticated: false, message: 'Unauthorized' });
      }
    };
  };
