function requireLogin(request, response, next) {

    if (!request.session.userId) {
        return response.redirect('/users/login');
    }
    next();
}

export default requireLogin;