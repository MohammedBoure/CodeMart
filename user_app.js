const { createClient } = supabase;
const supabaseUrl = 'https://fumikdcfkywapeklmwya.supabase.co';
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1bWlrZGNma3l3YXBla2xtd3lhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc4NDU2ODgsImV4cCI6MjA3MzQyMTY4OH0.AggpGvpPPL2rx4NL3q2iINBvJ0DjoI1HcLoUFMD1JCg';
const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1bWlrZGNma3l3YXBla2xtd3lhIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1Nzg0NTY4OCwiZXhwIjoyMDczNDIxNjg4fQ.vW6jr4BugxBTkULYwyVB7uQIufCeEkaUQQmJ-lHGle8';
const supabase = createClient(supabaseUrl, anonKey);
const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

function App() {
  const [session, setSession] = React.useState(null);
  const [selectedProgram, setSelectedProgram] = React.useState(null);
  const [showTrialModal, setShowTrialModal] = React.useState(false);
  const [trialData, setTrialData] = React.useState(null);
  const [showLicenseModal, setShowLicenseModal] = React.useState(false);
  const [licenseKey, setLicenseKey] = React.useState('');
  const [showImageModal, setShowImageModal] = React.useState(false);
  const [selectedImage, setSelectedImage] = React.useState('');
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [showLogin, setShowLogin] = React.useState(false);

  React.useEffect(() => {
    const fetchSession = async () => {
      setLoading(true);
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) throw error;
        setSession(session);
        setError('');
      } catch (err) {
        setError('فشل تحميل الجلسة: ' + err.message);
        console.error('Session error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div className="loading">جاري التحميل...</div>;

  return (
    <div className="container">
      <h1>واجهة المستخدم</h1>
      {error && <div className="error-message">{error}</div>}
      {session && (
        <button onClick={() => supabase.auth.signOut()} className="action-button logout">تسجيل الخروج</button>
      )}
      {selectedProgram ? (
        <ProgramDetails
          program={selectedProgram}
          session={session}
          setSelectedProgram={setSelectedProgram}
          setShowTrialModal={setShowTrialModal}
          setTrialData={setTrialData}
          setShowLicenseModal={setShowLicenseModal}
          setLicenseKey={setLicenseKey}
          setShowImageModal={setShowImageModal}
          setSelectedImage={setSelectedImage}
          setError={setError}
        />
      ) : session ? (
        <AllPrograms session={session} setSelectedProgram={setSelectedProgram} setError={setError} />
      ) : (
        <div>
          {!showLogin && (
            <button onClick={() => setShowLogin(true)} className="action-button request">تسجيل الدخول</button>
          )}
          {showLogin && <Login setSession={setSession} setError={setError} setShowLogin={setShowLogin} />}
          <NonOwnedPrograms setSelectedProgram={setSelectedProgram} setError={setError} />
        </div>
      )}
      {showTrialModal && trialData && (
        <div className="modal">
          <div className="modal-content">
            <h3>نسخة تجريبية</h3>
            <p><strong>رقم التفعيل:</strong> {trialData.destination_folder}</p>
            <p><strong>ينتهي في:</strong> {trialData.expiration ? new Date(trialData.expiration).toLocaleDateString('en-US') : 'غير معروف'}</p>
            <div className="form-buttons">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(trialData.destination_folder)
                    .then(() => {
                      console.log('تم النسخ إلى الحافظة');
                    })
                    .catch((err) => {
                      console.error('فشل النسخ:', err);
                    });
                }}
                className="action-button copy"
              >
                نسخ الرقم
              </button>
              <a
                href={trialData.trial_url || trialData.source_folder}
                target="_blank"
                rel="noopener noreferrer"
                className="action-button visit"
              >
                دخول إلى النسخة التجريبية
              </a>
              <button onClick={() => setShowTrialModal(false)} className="action-button cancel">إغلاق</button>
            </div>
          </div>
        </div>
      )}
      {showLicenseModal && licenseKey && (
        <div className="modal">
          <div className="modal-content">
            <h3>رقم التفعيل الكامل</h3>
            <p><strong>الرقم:</strong> {licenseKey}</p>
            <div className="form-buttons">
              <button
                onClick={() => navigator.clipboard.writeText(licenseKey)}
                className="action-button copy"
              >
                نسخ الرقم
              </button>
              <button onClick={() => setShowLicenseModal(false)} className="action-button cancel">إغلاق</button>
            </div>
          </div>
        </div>
      )}
      {showImageModal && selectedImage && (
        <div className="full-image-modal" onClick={() => setShowImageModal(false)}>
          <img src={selectedImage} alt="صورة مكبرة" />
          <button onClick={() => setShowImageModal(false)}>×</button>
        </div>
      )}
    </div>
  );
}

function Login({ setSession, setError, setShowLogin }) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [localError, setLocalError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setSession(data.session);
      setLocalError('');
      setError('');
    } catch (err) {
      setLocalError(err.message);
      setError(err.message);
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin} className="form-container">
      <h2>تسجيل الدخول</h2>
      {localError && <div className="error-message">{localError}</div>}
      {loading && <div className="loading">جاري تسجيل الدخول...</div>}
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="البريد الإلكتروني" required />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="كلمة المرور" required />
      <div className="form-buttons">
        <button type="submit" disabled={loading}>دخول</button>
        <button type="button" onClick={() => setShowLogin(false)} className="action-button cancel">إلغاء</button>
      </div>
    </form>
  );
}

function NonOwnedPrograms({ setSelectedProgram, setError }) {
  const [programs, setPrograms] = React.useState([]);
  const [localError, setLocalError] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchNonOwnedPrograms() {
      setLoading(true);
      try {
        const { data: ownedProgramIds, error: ownedError } = await supabase
          .from('user_programs')
          .select('program_id');
        if (ownedError) throw ownedError;

        const ownedIds = ownedProgramIds ? ownedProgramIds.map(op => op.program_id) : [];
        const { data, error } = await supabase
          .from('programs')
          .select('*')
          .not('id', 'in', `(${ownedIds.length ? ownedIds.join(',') : '00000000-0000-0000-0000-000000000000'})`);
        if (error) throw error;

        setPrograms(data || []);
        setLocalError('');
        setError('');
      } catch (err) {
        setLocalError('فشل تحميل البرامج: ' + err.message);
        setError('فشل تحميل البرامج: ' + err.message);
        console.error('NonOwnedPrograms error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchNonOwnedPrograms();
  }, [setError]);

  if (loading) return <div className="loading">جاري تحميل البرامج...</div>;

  return (
    <div>
      <h2>البرامج المتوفرة</h2>
      {localError && <div className="error-message">{localError}</div>}
      {programs.length === 0 && !localError && <div className="error-message">لا توجد برامج متوفرة</div>}
      <div className="programs-grid">
        {programs.map(prog => (
          <div key={prog.id} className="card" onClick={() => setSelectedProgram(prog)}>
            <h3>{prog.name}</h3>
            <ProgramImages program_id={prog.id} limit={1} />
            <p>السعر: {prog.price || 'غير محدد'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllPrograms({ session, setSelectedProgram, setError }) {
  const [programs, setPrograms] = React.useState([]);
  const [localError, setLocalError] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchAllPrograms() {
      setLoading(true);
      try {
        const { data, error } = await supabase.from('programs').select('*');
        if (error) throw error;
        setPrograms(data || []);
        setLocalError('');
        setError('');
      } catch (err) {
        setLocalError('فشل تحميل البرامج: ' + err.message);
        setError('فشل تحميل البرامج: ' + err.message);
        console.error('AllPrograms error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchAllPrograms();
  }, [setError]);

  if (loading) return <div className="loading">جاري تحميل البرامج...</div>;

  return (
    <div>
      <h2>جميع البرامج</h2>
      {localError && <div className="error-message">{localError}</div>}
      {programs.length === 0 && !localError && <div className="error-message">لا توجد برامج متاحة</div>}
      <div className="programs-grid">
        {programs.map(prog => (
          <div key={prog.id} className="card" onClick={() => setSelectedProgram(prog)}>
            <h3>{prog.name}</h3>
            <ProgramImages program_id={prog.id} limit={1} />
            <p>السعر: {prog.price || 'غير محدد'}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProgramDetails({ program, session, setSelectedProgram, setShowTrialModal, setTrialData, setShowLicenseModal, setLicenseKey, setShowImageModal, setSelectedImage, setError }) {
  const [images, setImages] = React.useState([]);
  const [licenseCount, setLicenseCount] = React.useState(0);
  const [isOwned, setIsOwned] = React.useState(false);
  const [localError, setLocalError] = React.useState('');
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const { data: imagesData, error: imagesError } = await supabase
          .from('program_images')
          .select('*')
          .eq('program_id', program.id)
          .order('position');
        if (imagesError) throw imagesError;
        setImages(imagesData || []);

        if (session) {
          const { count, error: countError } = await supabase
            .from('license_keys')
            .select('id', { count: 'exact' })
            .eq('program_id', program.id)
            .eq('status', 'unused')
            .is('requested_by', null);
          if (countError) throw countError;
          setLicenseCount(count);

          const { data: ownershipData, error: ownershipError } = await supabase
            .from('user_programs')
            .select('id')
            .eq('user_id', session.user.id)
            .eq('program_id', program.id)
            .single();
          if (ownershipError && ownershipError.code !== 'PGRST116') {
            throw new Error(`فشل التحقق من ملكية البرنامج: ${ownershipError.message}`);
          }
          setIsOwned(!!ownershipData);
        }

        setLocalError('');
        setError('');
      } catch (err) {
        setLocalError('فشل تحميل التفاصيل: ' + err.message);
        setError('فشل تحميل التفاصيل: ' + err.message);
        console.error('ProgramDetails error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [program, session, setError]);

  const handleRequestLicense = async () => {
    if (!session) {
      setLocalError('يجب تسجيل الدخول لتتمكن من طلب رقم تفعيل.');
      setError('يجب تسجيل الدخول لتتمكن من طلب رقم تفعيل.');
      return;
    }

    setLoading(true);
    try {
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('auth_id', session.user.id)
        .single();
      if (userError || !user) {
        setLocalError('حساب المستخدم غير موجود في قاعدة البيانات. يرجى التواصل مع الدعم.');
        setError('حساب المستخدم غير موجود في قاعدة البيانات. يرجى التواصل مع الدعم.');
        return;
      }

      const { data, error } = await supabase
        .from('license_keys')
        .select('*')
        .eq('program_id', program.id)
        .eq('status', 'unused')
        .is('requested_by', null)
        .limit(1)
        .single();

      if (error || !data) {
        setLocalError('لا توجد مفاتيح متوفرة');
        setError('لا توجد مفاتيح متوفرة');
        return;
      }

      const { error: updateError } = await supabase
        .from('license_keys')
        .update({ requested_by: user.id, requested_at: new Date().toISOString() })
        .eq('id', data.id);

      if (updateError) {
        setLocalError(updateError.message);
        setError(updateError.message);
      } else {
        setLicenseKey(data.license_key);
        setShowLicenseModal(true);
        setLocalError('');
        setError('');
        setLicenseCount(prev => prev - 1);
      }
    } catch (err) {
      setLocalError('فشل طلب رقم التفعيل: ' + err.message);
      setError('فشل طلب رقم التفعيل: ' + err.message);
      console.error('License request error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestTrial = async () => {
    setLoading(true);
    try {
      // البحث عن سجل النسخة التجريبية للبرنامج المحدد
      const { data, error } = await supabase
        .from('auto_save_records')
        .select('*')
        .eq('program_id', program.id)
        .eq('status', 'success')
        .order('timestamp', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        setLocalError('لا توجد نسخة تجريبية متوفرة لهذا البرنامج');
        setError('لا توجد نسخة تجريبية متوفرة لهذا البرنامج');
        return;
      }

      // حساب تاريخ الانتهاء (7 أيام من تاريخ الإنشاء)
      const expiration = new Date(new Date(data.timestamp).getTime() + 7 * 24 * 60 * 60 * 1000);
      
      // التحقق من صلاحية النسخة التجريبية
      if (new Date() > expiration) {
        setLocalError('النسخة التجريبية منتهية الصلاحية');
        setError('النسخة التجريبية منتهية الصلاحية');
        return;
      }

      // استخدام destination_folder كرقم التفعيل و program.url كرابط الدخول
      setTrialData({ 
        destination_folder: data.destination_folder, 
        trial_url: program.url, // استخدام الرابط الخارجي كرابط دخول النسخة التجريبية
        source_folder: data.source_folder, 
        expiration 
      });
      setShowTrialModal(true);

      // تسجيل طلب النسخة التجريبية
      if (session) {
        await supabaseAdmin.from('trial_requests').insert({
          user_id: session.user.id,
          program_id: program.id,
          requested_at: new Date().toISOString(),
          trial_key: data.destination_folder,
        });
      }

      setLocalError('');
      setError('');
    } catch (err) {
      setLocalError('فشل طلب النسخة التجريبية: ' + err.message);
      setError('فشل طلب النسخة التجريبية: ' + err.message);
      console.error('Trial request error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">جاري تحميل التفاصيل...</div>;

  return (
    <div className="program-details">
      <button onClick={() => setSelectedProgram(null)} className="action-button cancel">العودة إلى البرامج</button>
      <h2>{program.name}</h2>
      {localError && <div className="error-message">{localError}</div>}
      <p><strong>السعر:</strong> {program.price || 'غير محدد'}</p>
      <div className="description">
        {window.ReactMarkdown ? (
          <window.ReactMarkdown remarkPlugins={[window.remarkGfm]}>{program.description || 'لا يوجد'}</window.ReactMarkdown>
        ) : (
          <p>{program.description || 'لا يوجد'}</p>
        )}
      </div>
      {/* تم إزالة الرابط الخارجي من هنا واستخدامه في رابط النسخة التجريبية */}
      {program.youtube_url && (
        <div>
          <h3>فيديو توضيحي</h3>
          <iframe
            src={program.youtube_url.split('&')[0].replace('watch?v=', 'embed/')}
            title={program.name}
            allowFullScreen
          ></iframe>
        </div>
      )}
      <h3>الصور</h3>
      <div className="images-grid">
        {images.length > 0 ? (
          images.map(img => (
            <div key={img.id} className="image-wrapper">
              <img
                src={img.image_url}
                alt={`صورة ${program.name}`}
                onClick={() => { setSelectedImage(img.image_url); setShowImageModal(true); }}
              />
            </div>
          ))
        ) : (
          <p>لا توجد صور متاحة</p>
        )}
      </div>
      {session && <p><strong>عدد أرقام التفعيل المتوفرة:</strong> {licenseCount}</p>}
      <div className="action-buttons">
        {session && (
          <button onClick={handleRequestLicense} className="action-button request" disabled={loading}>
            {loading ? 'جاري الطلب...' : 'طلب رقم تفعيل'}
          </button>
        )}
        <button onClick={handleRequestTrial} className="action-button trial" disabled={loading}>
          {loading ? 'جاري الطلب...' : 'طلب نسخة تجريبية'}
        </button>
      </div>
    </div>
  );
}

function ProgramImages({ program_id, limit }) {
  const [images, setImages] = React.useState([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function fetchImages() {
      setLoading(true);
      try {
        let query = supabase.from('program_images').select('*').eq('program_id', program_id).order('position');
        if (limit) query = query.limit(limit);
        const { data, error } = await query;
        if (error) throw error;
        setImages(data || []);
      } catch (err) {
        console.error('ProgramImages error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchImages();
  }, [program_id, limit]);

  if (loading) return <div className="loading">جاري تحميل الصور...</div>;

  return (
    <div>
      {images.map(img => (
        <img key={img.id} src={img.image_url} alt="صورة البرنامج" />
      ))}
    </div>
  );
}

ReactDOM.render(<App />, document.getElementById('root'));