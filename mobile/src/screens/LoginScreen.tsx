import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, TextInputProps, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { FONT, Text, TextInput } from '../components/ui/Typography';
import type { TextInput as RNTextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Check, Mail, MessageSquare } from 'lucide-react-native';
import { KeyboardAwareScrollView } from '../components/ui/KeyboardAwareScrollView';
import { OtpInput } from '../components/ui/OtpInput';
import { BRAND_GRADIENT, THEME } from '../constants/theme';
import { getGoogleIdToken } from '../services/google';
import { GoogleIcon } from '../components/common/GoogleIcon';
import type { LoginOptions } from '../types/api';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { isValidEmail, isValidPhone } from '../utils/format';
import { WEBSITE_URL } from '../config/api';
import { BackIcon } from '../components/common/AppIcons';

type Tab = 'signup' | 'login';
type Step = 'form' | 'verify' | 'password' | 'forgot';

const REMEMBER_KEY = 'vedrit.login.remember';

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

const looksLikeEmail = (value: string) => /[@a-z]/i.test(value);

const toDigits = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.length > 10 && digits.startsWith('91') ? digits.slice(-10) : digits.slice(0, 10);
};

const maskEmail = (value: string) => {
  const [user, domain] = value.trim().split('@');
  if (!domain) return value;
  const visible = user.length <= 2 ? user.slice(0, 1) : user.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(2, user.length - visible.length))}@${domain}`;
};

const maskPhone = (value: string) => `+91 ${value.slice(0, 2)}••••••${value.slice(-2)}`;

interface FieldProps extends TextInputProps {
  label: string;
  prefix?: string;
}

const Field = React.forwardRef<RNTextInput, FieldProps>(({ label, prefix, style, ...input }, ref) => {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
      <View style={[styles.field, focused && styles.fieldOn]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          ref={ref}
          placeholderTextColor="#B0A597"
          selectionColor={THEME.colors.primarySaffron}
          style={[styles.input, style]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...input}
        />
      </View>
    </View>
  );
});
Field.displayName = 'Field';

export const LoginScreen: React.FC = () => {
  const { completeLogin } = useAuth();
  const codeRef = useRef<RNTextInput>(null);

  const [tab, setTab] = useState<Tab>('signup');
  const [step, setStep] = useState<Step>('form');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [options, setOptions] = useState<LoginOptions>({ email: true, sms: true, password: true });

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [sentTo, setSentTo] = useState<('email' | 'sms')[]>([]);
  const [loginChannel, setLoginChannel] = useState<'email' | 'sms'>('email');
  const [loginTarget, setLoginTarget] = useState('');
  const [forgotFlow, setForgotFlow] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const idIsEmail = looksLikeEmail(identifier);
  const cleanId = idIsEmail ? identifier.trim() : toDigits(identifier);
  const idIsPhone = Boolean(identifier.trim()) && !idIsEmail;
  const signupMode = tab === 'signup';

  useEffect(() => {
    api.loginConfig().then(setOptions).catch(() => undefined);
    SecureStore.getItemAsync(REMEMBER_KEY)
      .then((saved) => {
        if (!saved) return;
        let value = saved;
        if (saved.startsWith('{')) {
          try {
            value = String(JSON.parse(saved).email || '');
          } catch {
            value = '';
          }
        }
        if (value) setIdentifier(value);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const reset = () => {
    setError(null);
    setNotice(null);
    setResendIn(0);
    setCode('');
    setPassword('');
    setConfirm('');
  };

  const switchTab = (next: Tab) => {
    reset();
    setForgotFlow(false);
    setTab(next);
    setStep('form');
  };

  const backToForm = () => {
    reset();
    setForgotFlow(false);
    setStep('form');
  };

  const run = async (task: () => Promise<void>) => {
    setLoading(true);
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  };

  const celebrate = async (result: Awaited<ReturnType<typeof api.loginEmail>>, remember: string) => {
    SecureStore.setItemAsync(REMEMBER_KEY, remember).catch(() => undefined);
    setDone(result.isNewUser ? 'Account created' : 'Login successful');
    await new Promise((resolve) => setTimeout(resolve, 1100));
    await completeLogin(result);
  };

  const finishLogin = async (task: () => Promise<Awaited<ReturnType<typeof api.loginEmail>>>, remember: string) => {
    await celebrate(await task(), remember);
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'forgot') {
        reset();
        setStep('password');
      } else if (step !== 'form') backToForm();
      else return false;
      return true;
    });
    return () => sub.remove();
  });

  const focusCode = () => setTimeout(() => codeRef.current?.focus(), 350);

  const sendSignup = () => {
    if (!isValidEmail(email)) return setError('Enter a valid email address');
    if (!isValidPhone(toDigits(phone))) return setError('Enter a valid 10-digit mobile number');
    run(async () => {
      const res = await api.requestSignupOtp({ email: email.trim(), phone: toDigits(phone) });
      setSentTo(res.channels);
      setResendIn(res.resendInSeconds || 30);
      setStep('verify');
      focusCode();
    });
  };

  const sendLogin = () => {
    if (!cleanId) return setError('Enter your mobile number or email');
    if (idIsEmail ? !isValidEmail(cleanId) : !isValidPhone(cleanId)) return setError(idIsEmail ? 'Enter a valid email address' : 'Enter a valid 10-digit mobile number');
    run(async () => {
      const res = await api.requestLoginOtp({ identifier: cleanId });
      if (res.needsDetails) {
        if (idIsEmail) setEmail(cleanId);
        else setPhone(cleanId);
        setTab('signup');
        setNotice('No account found. Create one to continue.');
        return;
      }
      setLoginChannel(res.channel);
      setLoginTarget(res.target || cleanId);
      setResendIn(res.resendInSeconds || 30);
      setStep('verify');
      focusCode();
    });
  };

  const startGoogle = () => {
    run(async () => {
      const idToken = await getGoogleIdToken(options.googleClientId || '');
      if (!idToken) return;
      const result = await api.googleAuth(idToken);
      await celebrate(result, result.user.email);
    });
  };

  const sendForgot = () => {
    if (!isValidEmail(cleanId)) return setError('Enter the email of your account');
    run(async () => {
      const res = await api.forgotPassword(cleanId);
      setForgotFlow(true);
      setLoginChannel('email');
      setResendIn(res.resendInSeconds);
      setStep('verify');
      focusCode();
    });
  };

  const resend = () => {
    if (resendIn > 0 || loading) return;
    run(async () => {
      let res: { resendInSeconds?: number };
      if (forgotFlow) res = await api.forgotPassword(cleanId);
      else if (signupMode) res = await api.requestSignupOtp({ email: email.trim(), phone: toDigits(phone) });
      else res = await api.requestLoginOtp({ identifier: cleanId });
      setCode('');
      setResendIn(res.resendInSeconds || 30);
      focusCode();
    });
  };

  const submit = (otpCode = code) => {
    if (step === 'password') {
      if (!isValidEmail(cleanId)) return setError('Use your email address with a password');
      if (!password) return setError('Enter your password');
      return run(() => finishLogin(() => api.loginEmail(cleanId, password), cleanId));
    }
    if (!/^\d{6}$/.test(otpCode)) return setError('Enter the 6-digit code');
    if (forgotFlow) {
      if (password.length < 8) return setError('Password must be at least 8 characters');
      if (password !== confirm) return setError('Passwords do not match');
      return run(() => finishLogin(() => api.resetPassword(cleanId, otpCode, password), cleanId));
    }
    if (signupMode) {
      return run(() => finishLogin(() => api.verifySignupOtp({ email: email.trim(), phone: toDigits(phone), otp: otpCode }), email.trim()));
    }
    return run(() => finishLogin(() => api.verifyLoginOtp({ identifier: cleanId, otp: otpCode }), cleanId));
  };

  const button = (title: string, onPress: () => void) => (
    <TouchableOpacity onPress={onPress} disabled={loading} activeOpacity={0.85} style={[styles.buttonWrap, loading && styles.buttonBusy]} accessibilityRole="button" accessibilityState={{ busy: loading, disabled: loading }}>
      <LinearGradient colors={BRAND_GRADIENT} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
        {loading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{title}</Text>}
      </LinearGradient>
    </TouchableOpacity>
  );

  const banner = error ? (
    <Animated.Text entering={FadeIn} style={styles.error}>{error}</Animated.Text>
  ) : notice ? (
    <Animated.Text entering={FadeIn} style={styles.notice}>{notice}</Animated.Text>
  ) : null;

  const sentChip = (channel: 'email' | 'sms', value: string) => (
    <View style={styles.chip} key={channel}>
      {channel === 'email' ? <Mail size={15} color={C.primarySaffron} /> : <MessageSquare size={15} color={C.primarySaffron} />}
      <Text style={styles.chipText} numberOfLines={1}>{value}</Text>
      <Check size={14} color={C.bilvaGreen} />
    </View>
  );

  const emailField = (value: string, onChange: (v: string) => void) => (
    <Field label="Email" value={value} onChangeText={(v) => { onChange(v); setError(null); }} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
  );

  const phoneField = (
    <Field label="Mobile number" prefix="+91" value={phone} onChangeText={(v) => { setPhone(v.replace(/\D/g, '').slice(0, 10)); setError(null); }} placeholder="10-digit number" keyboardType="phone-pad" autoComplete="tel" maxLength={10} />
  );

  const renderVerify = () => (
    <>
      <View style={styles.chips}>
        {forgotFlow
          ? sentChip('email', maskEmail(cleanId))
          : signupMode
            ? sentTo.map((c) => sentChip(c, c === 'email' ? maskEmail(email) : maskPhone(toDigits(phone))))
            : sentChip(loginChannel, loginChannel !== 'email' ? maskPhone(cleanId) : loginTarget.includes('•') ? loginTarget : maskEmail(loginTarget))}
      </View>
      <OtpInput ref={codeRef} value={code} onChange={(v) => { setCode(v); setError(null); }} hasError={Boolean(error)} onComplete={forgotFlow ? undefined : (c) => submit(c)} />
      {forgotFlow ? (
        <View style={[styles.stack, styles.gapTop]}>
          <Field label="New password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoCapitalize="none" />
          <Field label="Confirm password" value={confirm} onChangeText={setConfirm} placeholder="Re-enter password" secureTextEntry autoCapitalize="none" />
        </View>
      ) : null}
      {banner}
      {button(forgotFlow ? 'Reset password' : 'Verify', () => submit())}
      <TouchableOpacity onPress={resend} disabled={resendIn > 0 || loading} style={styles.center}>
        <Text style={[styles.link, resendIn > 0 && styles.linkOff]}>{resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}</Text>
      </TouchableOpacity>
    </>
  );

  const renderForm = () => (
    <>
      <View style={styles.stack}>
        {signupMode ? (
          <>
            {emailField(email, setEmail)}
            {phoneField}
          </>
        ) : (
          <Field
            label="Mobile number or email"
            prefix={idIsPhone ? '+91' : undefined}
            value={identifier}
            onChangeText={(v) => { setIdentifier(v); setError(null); }}
            placeholder="Mobile number or email"
            keyboardType={idIsPhone ? 'phone-pad' : 'email-address'}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
          />
        )}
      </View>
      {banner}
      {signupMode ? button('Sign Up', sendSignup) : button('Login', sendLogin)}

      {options.google ? (
        <>
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or</Text>
            <View style={styles.dividerLine} />
          </View>
          <TouchableOpacity onPress={startGoogle} disabled={loading} activeOpacity={0.8} style={styles.social} accessibilityRole="button" accessibilityLabel={signupMode ? 'Sign up with Google' : 'Login with Google'}>
            <GoogleIcon size={24} />
          </TouchableOpacity>
        </>
      ) : null}
    </>
  );

  const renderPassword = () => (
    <>
      <View style={styles.stack}>
        {emailField(identifier, setIdentifier)}
        <Field label="Password" value={password} onChangeText={setPassword} placeholder="Enter your password" secureTextEntry autoCapitalize="none" autoComplete="password" />
      </View>
      <TouchableOpacity onPress={() => { reset(); setStep('forgot'); }} style={styles.forgot}>
        <Text style={styles.muted}>Forgot Password?</Text>
      </TouchableOpacity>
      {banner}
      {button('Login', () => submit())}
    </>
  );

  const renderForgot = () => (
    <>
      {emailField(identifier, setIdentifier)}
      {banner}
      {button('Send code', sendForgot)}
    </>
  );

  const title = step === 'verify' ? 'Verify' : step === 'forgot' ? 'Reset password' : step === 'password' ? 'Login' : signupMode ? 'Create account' : 'Welcome back';

  const tabs = (
    <View style={styles.segment}>
      {(['login', 'signup'] as Tab[]).map((item) => (
        <TouchableOpacity
          key={item}
          onPress={() => item !== tab && switchTab(item)}
          activeOpacity={0.8}
          style={[styles.segmentItem, tab === item && styles.segmentOn]}
          accessibilityRole="tab"
          accessibilityState={{ selected: tab === item }}
        >
          <Text style={[styles.segmentText, tab === item && styles.segmentTextOn]}>{item === 'login' ? 'Login' : 'Sign Up'}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.root}>
      <LinearGradient colors={['#FFF1EA', '#FFFFFF']} style={styles.glow} pointerEvents="none" />
      <KeyboardAwareScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View style={styles.header}>
            {step !== 'form' ? (
              <TouchableOpacity onPress={step === 'forgot' ? () => { reset(); setStep('password'); } : backToForm} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
                <BackIcon size={20} color={C.heading} />
              </TouchableOpacity>
            ) : null}
            <Text style={styles.wordmark} accessibilityRole="image" accessibilityLabel="VedRit">
              Ved<Text style={[styles.wordmark, styles.wordmarkAccent]}>Rit</Text>
            </Text>
          </View>

          <Animated.View key={`${step}-${tab}`} entering={FadeInDown.duration(260)}>
            <Pressable onLongPress={() => options.password && (reset(), setStep('password'))} delayLongPress={900} accessibilityRole="header">
              <Text style={styles.title}>{title}</Text>
            </Pressable>
            {step === 'form' ? tabs : null}
            {step === 'verify' ? renderVerify() : step === 'password' ? renderPassword() : step === 'forgot' ? renderForgot() : renderForm()}
          </Animated.View>

          <View style={styles.footer}>
            <Text style={styles.legal} onPress={() => Linking.openURL(`${WEBSITE_URL}/privacy-policy`)}>
              Privacy Policy
            </Text>
          </View>
        </View>
      </KeyboardAwareScrollView>

      {done ? (
        <Animated.View entering={FadeIn.duration(200)} style={styles.done}>
          <Animated.View entering={ZoomIn.springify()}>
            <LinearGradient colors={BRAND_GRADIENT} style={styles.doneCircle}>
              <Check size={52} color="#FFFFFF" strokeWidth={3} />
            </LinearGradient>
          </Animated.View>
          <Animated.Text entering={FadeInDown.delay(200)} style={styles.doneText}>{done}</Animated.Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
};

const C = THEME.colors;
const LINE = '#EADFD8';

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 300 },
  scroll: { flexGrow: 1, paddingHorizontal: 24 },
  column: { flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center', paddingTop: 28 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 46 },
  wordmark: { fontFamily: FONT.heading, fontSize: 30, lineHeight: 40, color: '#24130B', letterSpacing: -0.9, includeFontPadding: false },
  wordmarkAccent: { color: '#F4593F' },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: LINE, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '700', color: C.heading, letterSpacing: -0.4, marginTop: 34, marginBottom: 18 },
  segment: { flexDirection: 'row', backgroundColor: '#FFEFE8', borderRadius: 16, padding: 4, marginBottom: 26 },
  segmentItem: { flex: 1, height: 40, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segmentOn: { backgroundColor: '#FFFFFF', elevation: 2, shadowColor: '#C65D24', shadowOpacity: 0.16, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  segmentText: { fontSize: 14, fontWeight: '600', color: C.mutedText },
  segmentTextOn: { color: '#E8512F', fontWeight: '700' },
  stack: { gap: 14 },
  gapTop: { marginTop: 18 },
  label: { fontSize: 12.5, fontWeight: '600', color: C.bodyText, marginBottom: 6 },
  labelOn: { color: '#E8512F' },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, borderRadius: 14, borderWidth: 1.5, borderColor: LINE, backgroundColor: '#FFFBF9', paddingHorizontal: 14 },
  fieldOn: { borderColor: '#F4693A', backgroundColor: '#FFFFFF' },
  prefix: { color: C.heading, fontSize: 14.5, fontWeight: '700' },
  input: { flex: 1, color: C.heading, fontSize: 14.5, padding: 0, height: '100%' },
  buttonWrap: { marginTop: 22 },
  button: { height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  buttonBusy: { opacity: 0.75 },
  buttonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: LINE },
  dividerText: { fontSize: 13, color: C.mutedText },
  social: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: LINE, backgroundColor: '#FFFFFF' },
  error: { color: '#B91C1C', fontSize: 14, fontWeight: '600', marginTop: 14 },
  notice: { color: '#E8512F', fontSize: 14, fontWeight: '600', marginTop: 14 },
  chips: { gap: 8, marginBottom: 22 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FFF1EA', borderRadius: 14, paddingHorizontal: 15, height: 46 },
  chipText: { flex: 1, fontSize: 14, fontWeight: '600', color: C.heading },
  center: { alignSelf: 'center', marginTop: 18 },
  forgot: { alignSelf: 'flex-end', marginTop: 12 },
  link: { color: '#E8512F', fontWeight: '700', fontSize: 14.5 },
  linkOff: { color: C.mutedText },
  muted: { color: C.mutedText, fontSize: 14 },
  footer: { marginTop: 'auto', paddingTop: 36, paddingBottom: 20, alignItems: 'center' },
  legal: { fontSize: 12.5, color: C.mutedText, textDecorationLine: 'underline' },
  done: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  doneCircle: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  doneText: { marginTop: 22, fontSize: 21, fontWeight: '700', color: C.heading },
});
