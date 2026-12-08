import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Linking, Pressable, StyleSheet, TextInputProps, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BrandMark } from '../components/common/BrandLogo';
import { WelcomeView } from '../components/auth/WelcomeView';
import { Text, TextInput } from '../components/ui/Typography';
import type { TextInput as RNTextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Check, Mail, MessageSquare } from 'lucide-react-native';
import { KeyboardAwareScrollView } from '../components/ui/KeyboardAwareScrollView';
import { OtpInput } from '../components/ui/OtpInput';
import { THEME } from '../constants/theme';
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
  const [devOtp, setDevOtp] = useState<string | undefined>();
  const [options, setOptions] = useState<LoginOptions>({ email: true, sms: true, password: true });

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [sentTo, setSentTo] = useState<('email' | 'sms')[]>([]);
  const [loginChannel, setLoginChannel] = useState<'email' | 'sms'>('email');
  const [forgotFlow, setForgotFlow] = useState(false);
  const [started, setStarted] = useState(false);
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
    setDevOtp(undefined);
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
      if (!started) return false;
      if (step === 'forgot') {
        reset();
        setStep('password');
      } else if (step !== 'form') backToForm();
      else setStarted(false);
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
      setDevOtp(res.devOtp);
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
      setDevOtp(res.devOtp);
      setResendIn(res.resendInSeconds || 30);
      setStep('verify');
      focusCode();
    });
  };

  const startGoogle = () => {
    if (!options.google) return setError('Google sign in is coming soon');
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
      setDevOtp(res.devOtp);
      setResendIn(res.resendInSeconds);
      setStep('verify');
      focusCode();
    });
  };

  const resend = () => {
    if (resendIn > 0 || loading) return;
    run(async () => {
      let res: { devOtp?: string; resendInSeconds?: number };
      if (forgotFlow) res = await api.forgotPassword(cleanId);
      else if (signupMode) res = await api.requestSignupOtp({ email: email.trim(), phone: toDigits(phone) });
      else res = await api.requestLoginOtp({ identifier: cleanId });
      setCode('');
      setDevOtp(res.devOtp);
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
      <LinearGradient colors={['#F7A94E', '#D9601F', '#9E2A1A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.button}>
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
            : sentChip(loginChannel, loginChannel === 'email' ? maskEmail(cleanId) : maskPhone(cleanId))}
      </View>
      <OtpInput ref={codeRef} value={code} onChange={setCode} hasError={Boolean(error)} onComplete={forgotFlow ? undefined : (c) => submit(c)} />
      {devOtp ? <Text style={styles.devHint}>Test code: {devOtp}</Text> : null}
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

      {options.google || !options.googleClientId ? (
        <>
          <Text style={styles.or}>or</Text>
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

  if (!started) return <WelcomeView onStart={() => setStarted(true)} />;

  const title =
    step === 'verify' ? 'Verify' : step === 'forgot' ? 'Reset Password' : step === 'password' ? 'Login' : signupMode ? 'Sign Up' : 'Login';

  return (
    <SafeAreaView style={styles.root}>
      {step !== 'form' ? (
        <TouchableOpacity onPress={step === 'forgot' ? () => { reset(); setStep('password'); } : backToForm} style={styles.back} hitSlop={10} accessibilityRole="button" accessibilityLabel="Back">
          <BackIcon size={22} color={C.heading} />
        </TouchableOpacity>
      ) : null}

      <KeyboardAwareScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <Animated.View entering={ZoomIn.duration(450)} style={styles.logo}>
            <BrandMark size={92} />
          </Animated.View>

          <Animated.View key={`${step}-${tab}`} entering={FadeInRight.duration(320)}>
            <Pressable onLongPress={() => options.password && (reset(), setStep('password'))} delayLongPress={900} accessibilityRole="header">
              <Text style={styles.title}>{title}</Text>
            </Pressable>
            {step === 'verify' ? renderVerify() : step === 'password' ? renderPassword() : step === 'forgot' ? renderForgot() : renderForm()}
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(250)} style={styles.footer}>
            {step === 'form' ? (
              <View style={styles.switchRow}>
                <Text style={styles.muted}>{signupMode ? 'Already have an account?' : "Don't have an account?"}</Text>
                <TouchableOpacity onPress={() => switchTab(signupMode ? 'login' : 'signup')} hitSlop={10} accessibilityRole="button">
                  <Text style={styles.link}>{signupMode ? 'Login' : 'Sign Up'}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            <Text style={styles.legal} onPress={() => Linking.openURL(`${WEBSITE_URL}/privacy-policy`)}>
              Privacy Policy
            </Text>
          </Animated.View>
        </View>
      </KeyboardAwareScrollView>

      {done ? (
        <Animated.View entering={FadeIn.duration(200)} style={styles.done}>
          <Animated.View entering={ZoomIn.springify()}>
            <LinearGradient colors={['#F7A94E', '#D9601F', '#9E2A1A']} style={styles.doneCircle}>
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
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  scroll: { flexGrow: 1, paddingHorizontal: 28 },
  column: { flex: 1, width: '100%', maxWidth: 460, alignSelf: 'center' },
  back: { position: 'absolute', top: 52, left: 20, zIndex: 2, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  logo: { alignItems: 'center', marginTop: 56 },
  title: { fontSize: 28, fontWeight: '700', color: C.heading, textAlign: 'center', marginTop: 18, marginBottom: 30 },
  stack: { gap: 22 },
  gapTop: { marginTop: 22 },
  label: { fontSize: 13.5, color: C.mutedText },
  labelOn: { color: C.primarySaffron },
  field: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderBottomWidth: 1, borderBottomColor: '#BFB4A6' },
  fieldOn: { borderBottomWidth: 2, borderBottomColor: C.primarySaffron },
  prefix: { color: C.heading, fontSize: 17, fontWeight: '600' },
  input: { flex: 1, color: C.heading, fontSize: 17, padding: 0, height: '100%' },
  buttonWrap: { marginTop: 34 },
  button: { height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center' },
  buttonBusy: { opacity: 0.75 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  or: { textAlign: 'center', fontSize: 15, color: C.mutedText, marginVertical: 18 },
  social: { alignSelf: 'center', width: 52, height: 52, borderRadius: 26, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', elevation: 5, shadowColor: '#382016', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 2, height: 4 } },
  error: { color: '#B91C1C', fontSize: 14, fontWeight: '600', marginTop: 14, textAlign: 'center' },
  notice: { color: C.primarySaffron, fontSize: 14, fontWeight: '600', marginTop: 14, textAlign: 'center' },
  devHint: { fontSize: 13, color: C.bilvaGreen, marginTop: 10, textAlign: 'center' },
  chips: { gap: 8, marginBottom: 22 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: C.softSaffronBg, borderRadius: 21, paddingHorizontal: 15, height: 42 },
  chipText: { flex: 1, fontSize: 14, fontWeight: '600', color: C.heading },
  center: { alignSelf: 'center', marginTop: 18 },
  forgot: { alignSelf: 'flex-end', marginTop: 10 },
  link: { color: C.primarySaffron, fontWeight: '700', fontSize: 14.5 },
  linkOff: { color: C.mutedText },
  muted: { color: C.mutedText, fontSize: 14 },
  footer: { marginTop: 'auto', paddingTop: 32, paddingBottom: 18, alignItems: 'center', gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legal: { fontSize: 12, color: C.mutedText, textDecorationLine: 'underline' },
  done: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  doneCircle: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  doneText: { marginTop: 22, fontSize: 21, fontWeight: '700', color: C.heading },
});
