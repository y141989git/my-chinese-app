(function () {
  'use strict';

  const config = window.SUPABASE_CONFIG;
  const client = window.supabase.createClient(
    config.url,
    config.publishableKey
  );


  function dictionaryCache(mode, key, value) {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('chinese-private-cache', 1);

      request.onupgradeneeded = () => {
        request.result.createObjectStore('files');
      };

      request.onerror = () => reject(request.error);

      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('files', mode);
        const store = tx.objectStore('files');
        const op = mode === 'readonly'
          ? store.get(key)
          : store.put(value, key);

        tx.oncomplete = () => {
          db.close();
          resolve(op.result);
        };

        tx.onerror = () => {
          db.close();
          reject(tx.error);
        };
      };
    });
  }

  let offlineUser = null;
  window.ChineseAuth = {
    async localSession() {
      if (!navigator.onLine) {
        try {
          const id = localStorage.getItem('chinese-offline-user');
          if (id) return {user:{id},offline:true};
        } catch {}
      }
      const session = await this.session();
      if (session) {
        offlineUser = session.user.id;
        localStorage.setItem('chinese-offline-user', offlineUser);
      }
      return session;
    },
    client,

    async session() {
      const { data, error } =
        await client.auth.getSession();
      if (error) throw error;
      return data.session;
    },

    async login(email, password) {
      const { data, error } =
        await client.auth.signInWithPassword({
          email, password
        });
      if (error) throw error;
      return data.session;
    },

    async logout() {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      localStorage.removeItem('chinese-offline-user');
      location.reload();
    },

    async dictionary(name) {
      await window.ChineseLoginReady;

      if (!['source.json', 'raw.json'].includes(name))
        throw Error('Недопустимый файл');

      const session = await this.localSession();
      if (!session) throw Error('Требуется вход');

      const key = session.user.id + '/' + name;

      let cached = null;

      try {
        cached = await dictionaryCache('readonly', key);
      } catch {}

      if (cached && (!navigator.onLine ||
          Date.now() - cached.savedAt < 3600000)) {
        return cached.content;
      }

      try {
        const { data, error } = await client.storage
          .from('chinese-private')
          .download(key);

        if (error) throw error;

        const content = JSON.parse(await data.text());

        try {
          await dictionaryCache('readwrite', key, {
            content,
            savedAt: Date.now()
          });
        } catch {}

        return content;

      } catch (error) {
        if (cached && !navigator.onLine)
          return cached.content;
        throw error;
      }
    },

    async material(name) {
      const session = await this.localSession();
      if (!session) throw Error('Требуется вход');
      const key = session.user.id + '/material/' + name;
      let cached;
      try { cached = await dictionaryCache('readonly',key); } catch {}
      if (!navigator.onLine && cached) return cached.content;
      const {data,error} = await client.from('private_materials')
        .select('content').eq('user_id',session.user.id)
        .eq('material_key',name).single();
      if (error) throw error;
      try { await dictionaryCache('readwrite',key,{content:data.content,savedAt:Date.now()}); } catch {}
      return data.content;
    }
  };
})();
