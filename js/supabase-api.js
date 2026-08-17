/**
 * Capa de datos OISO Becas.
 * La llave publishable es segura para el navegador; RLS protege las tablas.
 */
const SupabaseAPI = (() => {
  const config = window.OISO_SUPABASE_CONFIG || {};
  const client = window.supabase?.createClient(config.url, config.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  function ensureClient() {
    if (!client) {
      const error = new Error('No pudimos conectar con el sistema de postulaciones. Recarga la página.');
      error.code = 'SUPABASE_NOT_READY';
      throw error;
    }
  }

  function assertResult(data, error) {
    if (error) {
      const wrapped = new Error('No pudimos comunicarnos con el sistema. Inténtalo nuevamente.');
      wrapped.code = error.code || 'DATABASE_ERROR';
      throw wrapped;
    }
    if (!data?.ok) {
      const wrapped = new Error(data?.message || 'No pudimos completar la operación.');
      wrapped.code = data?.code || 'OPERATION_ERROR';
      throw wrapped;
    }
    return data;
  }

  return {
    async register(lead, program = {}) {
      ensureClient();
      const { data, error } = await client.rpc('register_lead', {
        p_first_name: lead.nombres,
        p_last_name: lead.apellidos,
        p_email: lead.correo,
        p_country: lead.pais,
        p_phone: lead.telefono,
        p_area_id: program.areaId || null,
        p_area_label: program.areaLabel || null,
        p_area_icon: program.areaIcon || null,
        p_destination_code: program.countryCode || null,
        p_destination_label: program.countryLabel || null,
        p_destination_flag: program.countryFlag || null
      });
      return assertResult(data, error);
    },

    async verifyAccess(email, accessToken) {
      ensureClient();
      const { data, error } = await client.rpc('verify_authenticated_exam_access', {
        p_email: email,
        p_access_token: accessToken
      });
      if (error || data !== true) {
        const wrapped = new Error('No encontramos una autorización válida para este examen.');
        wrapped.code = 'ACCESS_DENIED';
        throw wrapped;
      }
      return true;
    },

    async saveExamResult(result, answers, disqualified) {
      ensureClient();
      const lead = result.lead || Storage.getLead();
      const { data, error } = await client.rpc('save_authenticated_exam_result', {
        p_email: lead.correo,
        p_access_token: lead.accessToken,
        p_score: result.score,
        p_total: result.total,
        p_scholarship_percentage: result.percentage,
        p_scholarship_tier: result.tier,
        p_scholarship_label: result.label,
        p_violations: result.violations || 0,
        p_disqualified: Boolean(disqualified),
        p_answers: answers || {},
        p_section_results: result.bySection || {}
      });
      return assertResult(data, error);
    },

    async getAuthProviders() {
      ensureClient();
      try {
        const response = await fetch(config.url + '/auth/v1/settings', {
          headers: { apikey: config.publishableKey }
        });
        if (!response.ok) return {};
        const settings = await response.json();
        return settings.external || {};
      } catch {
        return {};
      }
    },

    async signUpWithPassword(email, password, profile = {}) {
      ensureClient();
      const normalizedEmail = String(email).trim().toLowerCase();
      const { data, error } = await client.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: window.location.origin + '/dashboard.html',
          data: {
            first_name: String(profile.firstName || '').trim(),
            last_name: String(profile.lastName || '').trim(),
            full_name: (String(profile.firstName || '').trim() + ' ' + String(profile.lastName || '').trim()).trim(),
            country: String(profile.country || '').trim(),
            phone: String(profile.phone || '').trim()
          }
        }
      });
      if (error) {
        const message = error.code === 'weak_password'
          ? 'La contrase\u00f1a no cumple los requisitos de seguridad.'
          : error.code === 'over_email_send_rate_limit'
            ? 'Se alcanz\u00f3 el l\u00edmite temporal de correos. Espera unos minutos.'
            : 'No pudimos crear la cuenta. Revisa los datos e int\u00e9ntalo nuevamente.';
        const wrapped = new Error(message);
        wrapped.code = error.code || 'SIGNUP_ERROR';
        throw wrapped;
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error('Ya existe una cuenta con este correo. Ingresa o solicita un código.');
      }
      return data;
    },

    async signInWithPassword(email, password) {
      ensureClient();
      const { data, error } = await client.auth.signInWithPassword({
        email: String(email).trim().toLowerCase(),
        password
      });
      if (error) {
        const message = error.code === 'email_not_confirmed'
          ? 'Tu cuenta ya fue creada, pero falta confirmar tu correo. Revisa tu bandeja o reenv\u00eda la confirmaci\u00f3n.'
          : error.code === 'over_request_rate_limit'
            ? 'Hay demasiados intentos. Espera un momento antes de volver a ingresar.'
            : 'El correo o la contrase\u00f1a no son correctos.';
        const wrapped = new Error(message);
        wrapped.code = error.code || 'LOGIN_ERROR';
        throw wrapped;
      }
      return data;
    },

    async signInWithGoogle() {
      ensureClient();
      const redirectTo = window.location.origin + '/login.html';
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          scopes: 'openid email profile'
        }
      });
      if (error) throw new Error('No pudimos iniciar el acceso con Google.');
      return data;
    },

    async sendEmailCode(email) {
      ensureClient();
      const { error } = await client.auth.signInWithOtp({
        email: String(email).trim().toLowerCase(),
        options: { shouldCreateUser: false }
      });
      if (error?.code === 'over_email_send_rate_limit') {
        throw new Error('Se alcanzó el límite temporal de correos. Espera unos minutos e inténtalo otra vez.');
      }
      if (error) throw new Error('No encontramos una cuenta activa con este correo.');
      return true;
    },

    async verifyEmailCode(email, token) {
      ensureClient();
      const { data, error } = await client.auth.verifyOtp({
        email: String(email).trim().toLowerCase(),
        token: String(token).trim(),
        type: 'recovery'
      });
      if (error || !data.session) throw new Error('El código no es válido o ya venció.');
      return data;
    },
    async sendPasswordReset(email) {
      ensureClient();
      const { error } = await client.auth.resetPasswordForEmail(
        String(email).trim().toLowerCase(),
        { redirectTo: window.location.origin + '/reset-password.html' }
      );
      if (error?.code === 'over_email_send_rate_limit') {
        throw new Error('Se alcanzó el límite temporal de correos. Espera unos minutos e inténtalo otra vez.');
      }
      if (error) throw new Error('No pudimos enviar el correo para cambiar tu contraseña.');
      return true;
    },

    async updatePassword(password) {
      ensureClient();
      const { data, error } = await client.auth.updateUser({ password });
      if (error) throw new Error('No pudimos guardar la nueva contraseña.');
      return data;
    },
    async getSession() {
      ensureClient();
      const { data, error } = await client.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    async completeSignupContact(country, phone) {
      ensureClient();
      const { data, error } = await client.rpc('complete_my_signup_contact', {
        p_country: String(country || '').trim(),
        p_phone: String(phone || '').trim()
      });
      return assertResult(data, error);
    },

    async isAdmin() {
      ensureClient();
      const { data, error } = await client.rpc('current_user_is_admin');
      if (error) return false;
      return data === true;
    },

    async getAdminOverview() {
      ensureClient();
      const { data, error } = await client.rpc('get_admin_overview');
      if (error) {
        const wrapped = new Error(error.code === '42501'
          ? 'Esta cuenta no tiene permisos administrativos.'
          : 'No pudimos cargar la información administrativa.');
        wrapped.code = error.code || 'ADMIN_DATA_ERROR';
        throw wrapped;
      }
      return data;
    },
    async getAdminUserDocuments(leadId) {
      ensureClient();
      const { data, error } = await client
        .from('documents')
        .select('id,lead_id,document_type,storage_path,original_name,mime_type,size_bytes,status,reviewer_notes,uploaded_at,reviewed_at,reviewed_by')
        .eq('lead_id', leadId)
        .order('uploaded_at', { ascending: false });
      if (error) throw new Error('No pudimos cargar los documentos del postulante.');
      return data || [];
    },

    async reviewAdminDocument(documentId, status, reason = '') {
      ensureClient();
      const normalizedStatus = String(status || '').trim();
      const normalizedReason = String(reason || '').trim();
      if (!['pending', 'approved', 'rejected'].includes(normalizedStatus)) {
        throw new Error('Selecciona un estado v\u00e1lido.');
      }
      if (normalizedStatus === 'rejected' && normalizedReason.length < 3) {
        throw new Error('Escribe el motivo por el que el documento fue denegado.');
      }
      const { data, error } = await client
        .from('documents')
        .update({ status: normalizedStatus, reviewer_notes: normalizedStatus === 'rejected' ? normalizedReason : null })
        .eq('id', documentId)
        .select('id,status,reviewer_notes,reviewed_at,reviewed_by')
        .single();
      if (error) {
        const message = String(error.message || '');
        throw new Error(message.includes('REJECTION_REASON_REQUIRED')
          ? 'Escribe el motivo por el que el documento fue denegado.'
          : 'No pudimos guardar la revisi\u00f3n del documento.');
      }
      return data;
    },


    async getPortalData() {
      ensureClient();
      const { data: ensured, error: ensureError } = await client.rpc('ensure_my_application', {
        p_area_id: null,
        p_area_label: null,
        p_area_icon: null,
        p_destination_code: null,
        p_destination_label: null,
        p_destination_flag: null
      });
      assertResult(ensured, ensureError);
      const { data: lead, error } = await client.rpc('get_my_portal_data');
      if (error) throw error;
      return lead;
    },

    async getPrograms() {
      ensureClient();
      const { data, error } = await client
        .from('program_catalog')
        .select('id,area_id,title,provider,country_code,country_label,country_flag,modality,description,official_url,sort_order')
        .eq('active', true)
        .order('sort_order', { ascending: true });
      if (error) throw new Error('No pudimos cargar el catálogo de maestrías.');
      return data || [];
    },

    async saveProgramAssessment(answers, recommendedProgramIds) {
      ensureClient();
      const { data, error } = await client.rpc('save_my_program_assessment', {
        p_answers: answers,
        p_recommended_program_ids: recommendedProgramIds
      });
      return assertResult(data, error);
    },

    async selectProgram(programId) {
      ensureClient();
      const { data, error } = await client.rpc('select_my_program', {
        p_program_id: String(programId || '').trim()
      });
      return assertResult(data, error);
    },

    async updateProfile(profile) {
      ensureClient();
      const { data, error } = await client.rpc('update_my_profile', {
        p_first_name: String(profile.firstName || '').trim(),
        p_last_name: String(profile.lastName || '').trim(),
        p_country: String(profile.country || '').trim(),
        p_phone: String(profile.phone || '').trim()
      });
      return assertResult(data, error);
    },

    async getExamContext() {
      ensureClient();
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData.user) {
        const wrapped = new Error('Tu sesión venció. Ingresa nuevamente.');
        wrapped.code = 'AUTH_REQUIRED';
        throw wrapped;
      }
      const lead = await this.getPortalData();
      if (!lead) {
        const wrapped = new Error('No encontramos una postulación vinculada con tu cuenta.');
        wrapped.code = 'APPLICATION_NOT_FOUND';
        throw wrapped;
      }
      if (lead.exam_attempts?.length) {
        const wrapped = new Error('Ya completaste esta evaluación.');
        wrapped.code = 'EXAM_ALREADY_COMPLETED';
        throw wrapped;
      }
      await this.verifyAccess(lead.email, lead.exam_access_token);
      return {
        nombres: lead.first_name,
        apellidos: lead.last_name,
        correo: lead.email,
        pais: lead.country,
        telefono: lead.phone,
        accessToken: lead.exam_access_token,
        serverValidated: true,
        registeredAt: lead.registered_at
      };
    },


    async uploadDocument(leadId, documentType, file) {
      ensureClient();
      const allowedTypes = ['identity', 'degree', 'cv', 'payment_receipt'];
      const allowedMimeTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(documentType)) throw new Error('Tipo de documento no válido.');
      if (!allowedMimeTypes.includes(file?.type)) throw new Error('Usa un archivo PDF, JPG, PNG o WEBP.');
      if (file.size > 10 * 1024 * 1024) throw new Error('El archivo supera el límite de 10 MB.');
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData.user) throw new Error('Tu sesión venció. Ingresa nuevamente.');
      const safeName = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(-120);
      const uniqueId = globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
      const path = `${userData.user.id}/${leadId}/${documentType}/${Date.now()}-${uniqueId}-${safeName}`;
      const { error: uploadError } = await client.storage.from('application-documents').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error('No pudimos subir el archivo. Inténtalo nuevamente.');
      const { data, error } = await client.from('documents').insert({ lead_id: leadId, document_type: documentType, storage_path: path, original_name: file.name, mime_type: file.type, size_bytes: file.size }).select().single();
      if (error) throw new Error('El archivo subió, pero no pudimos registrarlo. Contacta a soporte.');
      return data;
    },

    async createDocumentUrl(path) {
      ensureClient();
      const { data, error } = await client.storage.from('application-documents').createSignedUrl(path, 120);
      if (error || !data?.signedUrl) throw new Error('No pudimos abrir el documento.');
      return data.signedUrl;
    },
    async signOut() {
      ensureClient();
      await client.auth.signOut();
    }
  };
})();
