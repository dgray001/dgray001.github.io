<?php

require_once(__DIR__ . '/force_include.php');
require_once(__DIR__ . '/config_path.php');

function oldFaithFactPdfNames(): array {
  return array(
    'family_issues/canonical_misconception_pope_pius_ix_and_the_churchs_teaching_on_abortion' => 'family_issues/canonical_misconceptions_pope_pius_ix_and_the_churchs_teaching_on_abortion',
    'family_issues/chastity_begins_at_home_parental_rights_and_chastity_education_one' => 'family_issues/chastity_begins_at_home_parental_rights_and_chastity_education',
    'family_issues/choose_life_that_they_might_live_the_truth_about_birth_control' => 'family_issues/choose_life_that_you_and_your_children_might_live_the_truth_about_birth_control',
    'family_issues/raising_tomorrows_saints_the_catholic_education_of_youth_one' => 'family_issues/raising_tomorrows_saints_the_catholic_education_of_youth',
    'general/hell_self_exclusion_from_god' => 'general/hell_the_self_exclusion_from_god',
    'general/jehovah_as_a_name_for_god' => 'general/jehovah_as_a_name_of_god',
    'general/nihil_obstat_&_imprimatur' => 'general/nihil_obstat_and_imprimatur',
    'general/no_man_is_an_island_associations_of_the_faithful' => 'general/no_mans_an_island_associations_of_the_faithful',
    'general/proclaiming_the_good_news_to_the_world_the_churchs_evagelizing_mission' => 'general/proclaiming_the_good_news_to_the_world_the_churchs_evangelizing_mission',
    'general/responding_to_scandal_within_the_church' => 'general/responding_to_scandals_in_the_church',
    'groups_and_people/st_francis_de_sales_patron_of_information_services' => 'groups_and_people/st_francis_de_sales_patron_of_cufs_information_services',
    'groups_and_people/the_welcome_wagon' => 'groups_and_people/the_welcome_wagon_my_experience_with_cuf_by_scott_hahn',
    'liturgy_and_sacraments/bread_and_wine_used_in_consecration_of_the_eucharist' => 'liturgy_and_sacraments/bread_and_wine_used_in_the_consecration_of_the_eucharist',
    'liturgy_and_sacraments/come_worship_the_lord__promoting_adoration_of_the_most_holy_eucharist' => 'liturgy_and_sacraments/come_worship_the_lord_promoting_adoration_of_the_most_holy_eucharist',
    'liturgy_and_sacraments/dogmatizing_discipline_papal_authority_modifying_the_mass_and_the_truth_about_quo_primum' => 'liturgy_and_sacraments/dogmatizing_discipline_papal_authority_modifying_the_mass_&_the_truth_about_quo_primum',
    'liturgy_and_sacraments/gospel_truth_concerning_lay_readers' => 'liturgy_and_sacraments/gospel_truth_concerning_lay_readers_the_role_of_the_laity_during_the_liturgy_of_the_word',
    'liturgy_and_sacraments/let_the_children_come_to_me_why_the_church_baptizes_babies' => 'liturgy_and_sacraments/let_the_children_come_to_me',
    'liturgy_and_sacraments/the_churchs_norms_for_cremation' => 'liturgy_and_sacraments/norms_for_cremation',
    'liturgy_and_sacraments/ordinary_and_extraordinary_eucharistic_ministers' => 'liturgy_and_sacraments/ordinary_and_extraordinary_ministers_of_holy_communion',
    'liturgy_and_sacraments/postures_and_gestures_during_mass' => 'liturgy_and_sacraments/postures_and_gestures_during_the_mass',
    'liturgy_and_sacraments/offertory_of_the_mass_when_to_stand' => 'liturgy_and_sacraments/preparation_of_the_gifts_when_to_stand',
    'liturgy_and_sacraments/saturday_vigil_masses' => 'liturgy_and_sacraments/saturday_vigil_mass',
    'liturgy_and_sacraments/spiritual_parents_the_role_of_god_parents_in_the_catholic_church' => 'liturgy_and_sacraments/spiritual_parents_the_role_of_godparents_in_the_catholic_church',
    'liturgy_and_sacraments/worthy_reception_of_holy_communion' => 'liturgy_and_sacraments/worthy_reception_of_communion',
    'sacred_scripture/apocalypse_not_now_the_church_the_millenium_and_the_rapture' => 'sacred_scripture/apocalypse_not_now_the_church_the_millennium_and_the_rapture',
    'sacred_scripture/call_no_man_father_understanding_matthew_23_9' => 'sacred_scripture/call_no_man_father_understanding_matthew_239',
    'sacred_scripture/eat_drink_and_be_catholic__the_biblical_prohibition_againsts_eating_blood' => 'sacred_scripture/eat_drink_and_be_catholic_the_biblical_prohibition_against_eating_blood',
    'sacred_scripture/his_name_is_john_the_beloved_disciple_and_the_author_of_the_fourth_gospel' => 'sacred_scripture/his_name_is_john_the_beloved_disciple_and_author_of_the_fourth_gospel',
  );
}

function renameFaithFactPdfs(mysqli $conn): void {
  global $config_path;
  foreach (oldFaithFactPdfNames() as $old => $new) {
    $old_path = $config_path . "faith_fact_pdfs/$old.pdf";
    $new_path = $config_path . "faith_fact_pdfs/$new.pdf";
    if (is_file($old_path) && !file_exists($new_path)) {
      rename($old_path, $new_path);
    }
  }
}
