package app.bored.play;

import android.content.Context;
import android.content.SharedPreferences;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** 화면(웹)이 알려 준 도장과 앞으로의 도전, 알림 설정. 위젯과 알림은 앱이 꺼져 있어도 이것만 보고 그린다. */
final class Store {
    final int run;
    final boolean done;
    /** 오늘 도전. 앱을 오래 열지 않아 모르면 빈 글자. */
    final String slug, title;

    private Store(int run, boolean done, String slug, String title) {
        this.run = run;
        this.done = done;
        this.slug = slug;
        this.title = title;
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("bored", Context.MODE_PRIVATE);
    }

    static Store today(Context c) {
        return read(prefs(c).getString("sync", ""), LocalDate.now());
    }

    static Store read(String json, LocalDate today) {
        try {
            JSONObject o = new JSONObject(json);
            JSONArray list = o.getJSONArray("days");
            Set<String> days = new HashSet<>();
            for (int i = 0; i < list.length(); i++) days.add(list.getString(i));
            boolean done = days.contains(today.toString());
            LocalDate d = done ? today : today.minusDays(1);
            int run = 0;
            for (; days.contains(d.toString()); d = d.minusDays(1)) run++;
            JSONObject next = o.getJSONObject("next").optJSONObject(today.toString());
            return new Store(run, done, next == null ? "" : next.optString("slug"), next == null ? "" : next.optString("title"));
        } catch (JSONException e) {
            return new Store(0, false, "", "");
        }
    }

    String path() {
        return slug.matches("[a-z0-9-]+") ? "/play/" + slug + "/" : "/mission/";
    }
}
