
  const bcrypt = require('bcryptjs');
  const jwt = require('jsonwebtoken');
  const jwtSecret = require('../config/jwtSecret');
  const User = require('../models/User');
  const { HTTP_STATUS, error } = require('../middleware/http');

  // ==========================================
  // VALIDATION
  // ==========================================

  // Kiểm tra định dạng email
  const isValidEmail = (email) => {
    if (typeof email !== 'string') return false;

    const emailPattern = /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    return emailPattern.test(email.trim());
  };

  // Kiểm tra độ mạnh mật khẩu
  const isStrongPassword = (password) =>
    typeof password === 'string' &&
    password.length >= 8 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password);

  // ==========================================
  // 1. API ĐĂNG KÝ (REGISTER)
  // ==========================================

  async function register(req, res, next) {
    try {
      const { name, email, password, phone, address } = req.body;

      // Kiểm tra dữ liệu đầu vào
      const normalizedName = typeof name === 'string' ? name.trim() : '';
      const normalizedEmail =
        typeof email === 'string' ? email.trim().toLowerCase() : '';

      if (!normalizedName || !normalizedEmail || !isStrongPassword(password)) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Tên, email và mật khẩu tối thiểu 8 ký tự gồm chữ và số là bắt buộc.',
          'INVALID_INPUT'
        );
      }

      // Kiểm tra định dạng email
      if (!isValidEmail(normalizedEmail)) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Email không đúng định dạng.',
          'INVALID_EMAIL'
        );
      }

      // Kiểm tra email đã tồn tại
      const [exists] = await User.emailExists(normalizedEmail);

      if (exists.length > 0) {
        return error(
          res,
          HTTP_STATUS.CONFLICT,
          'Email đã được sử dụng.',
          'EMAIL_ALREADY_EXISTS'
        );
      }

      // Mã hóa mật khẩu
      const passwordHash = await bcrypt.hash(password, 10);

      // Tạo tài khoản
      const [result] = await User.create({
        name: normalizedName,
        email: normalizedEmail,
        passwordHash,
        phone,
        address,
      });

      return res.status(HTTP_STATUS.CREATED).json({
        success: true,
        message: 'Đăng ký tài khoản thành công.',
        data: {
          id: result.insertId,
          name: normalizedName,
          email: normalizedEmail,
        },
      });
    } catch (err) {
      return next(err);
    }
  }

  // ==========================================
  // 2. API ĐĂNG NHẬP (LOGIN)
  // ==========================================

  async function login(req, res, next) {
    try {
      const { email, password } = req.body;

      // Kiểm tra dữ liệu đầu vào
      if (
        typeof email !== 'string' ||
        !email.trim() ||
        typeof password !== 'string' ||
        !password
      ) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'Vui lòng nhập đầy đủ email và mật khẩu.',
        });
      }

      const normalizedEmail = email.trim().toLowerCase();

      // Kiểm tra định dạng email
      if (!isValidEmail(normalizedEmail)) {
        return res.status(HTTP_STATUS.BAD_REQUEST).json({
          success: false,
          message: 'Email không đúng định dạng.',
        });
      }

      // Tìm tài khoản trong database
      const [rows] = await User.findByEmail(normalizedEmail);
      const user = rows[0];

      // Kiểm tra tài khoản và mật khẩu
      if (!user || !(await bcrypt.compare(password, user.password_hash))) {
        return res.status(HTTP_STATUS.UNAUTHORIZED).json({
          success: false,
          message: 'Đăng nhập thất bại. Email hoặc mật khẩu không đúng.',
        });
      }

      // Kiểm tra trạng thái tài khoản
      if (user.is_active === false || user.is_active === 0) {
        return res.status(HTTP_STATUS.FORBIDDEN).json({
          success: false,
          message: 'Đăng nhập thất bại. Tài khoản đã bị khóa.',
        });
      }

      // Trả kết quả đăng nhập
      const ipAddress = req.ip || req.headers['x-forwarded-for'] || null;
      const userAgent = String(req.get('user-agent') || '').slice(0, 250) || null;
      const db = require('../config/database');
      await db.execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [user.id]).catch(() => {});
      await db.execute(
        'INSERT INTO login_logs (user_id, email, ip_address, user_agent, status, note) VALUES (?, ?, ?, ?, ?, ?)',
        [user.id, normalizedEmail, ipAddress, userAgent, 'success', 'Đăng nhập thành công']
      ).catch(() => {});
      const userInfo = { id: user.id, name: user.name, email: user.email, phone: user.phone, address: user.address, role: user.role, is_active: Boolean(user.is_active), account_status: user.account_status || 'active', must_change_password: Boolean(user.must_change_password) };
      const [permissionRows] = await User.permissions(user.id);
      userInfo.permissions = permissionRows.map((row) => row.permission_key);
      const token = jwt.sign({ id: userInfo.id, role: userInfo.role, is_active: userInfo.is_active }, jwtSecret, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
      return res.status(HTTP_STATUS.OK).json({ success: true, message: '??ng nh?p th?nh c?ng.', token, user: userInfo });
    } catch (err) {
      return next(err);
    }
  }

  // ==========================================
  // 3. API LẤY THÔNG TIN CÁ NHÂN (ME)
  // ==========================================

  async function me(req, res, next) {
    try {
      const userId = req.user?.id || req.query.id;

      if (!userId) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Thiếu ID người dùng.',
          'MISSING_USER_ID'
        );
      }

      const [rows] = await User.findById(userId);

      if (!rows.length) {
        return error(
          res,
          HTTP_STATUS.NOT_FOUND,
          'Không tìm thấy người dùng.',
          'USER_NOT_FOUND'
        );
      }

      return res.status(HTTP_STATUS.OK).json({
        success: true,
        data: { ...rows[0], permissions: (await User.permissions(userId))[0].map((row) => row.permission_key) },
      });
    } catch (err) {
      return next(err);
    }
  }

  // ==========================================
  // 4. API CẬP NHẬT HỒ SƠ (UPDATE PROFILE)
  // ==========================================

  async function updateProfile(req, res, next) {
    try {
      const userId = req.user?.id || req.body.id;
      const { name, phone, address } = req.body;

      if (!userId) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Thiếu ID người dùng.',
          'MISSING_USER_ID'
        );
      }

      const normalizedName =
        typeof name === 'string' ? name.trim() : name;

      if (!normalizedName) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Tên người dùng không được để trống.',
          'INVALID_NAME'
        );
      }

      await User.updateProfile(
        userId,
        normalizedName,
        phone,
        address
      );

      return res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Cập nhật thành công.',
        data: {
          id: userId,
          name: normalizedName,
          phone,
          address,
        },
      });
    } catch (err) {
      return next(err);
    }
  }

  // ==========================================
  // 5. API ĐỔI MẬT KHẨU (CHANGE PASSWORD)
  // ==========================================

  async function changePassword(req, res, next) {
    try {
      const userId = req.user?.id || req.body.id;
      const { currentPassword, newPassword } = req.body;

      if (!userId) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Thiếu ID người dùng.',
          'MISSING_USER_ID'
        );
      }

      if (
        typeof currentPassword !== 'string' ||
        !currentPassword ||
        !isStrongPassword(newPassword)
      ) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Mật khẩu mới tối thiểu 8 ký tự, gồm chữ và số.',
          'WEAK_PASSWORD'
        );
      }

      // Lấy mật khẩu hiện tại
      const [rows] = await User.passwordHash(userId);

      if (
        !rows.length ||
        !(await bcrypt.compare(currentPassword, rows[0].password_hash))
      ) {
        return error(
          res,
          HTTP_STATUS.BAD_REQUEST,
          'Mật khẩu hiện tại không đúng.',
          'INVALID_PASSWORD'
        );
      }

      // Mã hóa mật khẩu mới
      const newHash = await bcrypt.hash(newPassword, 10);

      await User.updatePassword(userId, newHash);

      return res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Đổi mật khẩu thành công.',
      });
    } catch (err) {
      return next(err);
    }
  }

  // ==========================================
  // EXPORT CONTROLLERS
  // ==========================================

  module.exports = {
    register,
    login,
    me,
    updateProfile,
    changePassword,
  };
