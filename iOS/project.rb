require 'xcodeproj'
require 'fileutils'
Dir.chdir(__dir__)
project = Xcodeproj::Project.new('Bemi.xcodeproj')
target = project.new_target(:application, 'Bemi', :ios, '16.0')
target.add_file_references(Dir['*.swift'].sort.map { |name| project.main_group.new_file(name) })
target.resources_build_phase.add_file_reference(project.main_group.new_file('../Web/dist/Bemi.html'))
target.build_configurations.each do |config|
 config.build_settings.merge!({
 'PRODUCT_BUNDLE_IDENTIFIER'=>'com.zww.app.cn.com',
 'PRODUCT_NAME'=>'Bemi','SWIFT_VERSION'=>'5.0','TARGETED_DEVICE_FAMILY'=>'1',
 'DEVELOPMENT_LANGUAGE'=>'id','DEVELOPMENT_TEAM'=>'989CM2LH2W',
 'CODE_SIGN_STYLE'=>'Manual','CODE_SIGN_IDENTITY[sdk=iphoneos*]'=>'Apple Development',
 'PROVISIONING_PROFILE_SPECIFIER[sdk=iphoneos*]'=>'zww_dev',
 'CODE_SIGN_ENTITLEMENTS'=>'Bemi.entitlements','INFOPLIST_FILE'=>'Info.plist',
 'BEMI_SERVICE'=>'http://127.0.0.1:49317','MARKETING_VERSION'=>'1.0','CURRENT_PROJECT_VERSION'=>'1'
 })
end
project.root_object.development_region='id'
project.root_object.known_regions=['id','en','Base']
tests = project.new_target(:unit_test_bundle, 'BemiTests', :ios, '16.0')
tests.add_dependency(target)
tests.add_file_references([project.main_group.new_file('Tests/SessionTests.swift')])
tests.build_configurations.each do |config|
  config.build_settings.merge!({
    'GENERATE_INFOPLIST_FILE' => 'YES', 'PRODUCT_BUNDLE_IDENTIFIER' => 'local.bemi.BemiTests',
    'SWIFT_VERSION' => '5.0', 'TARGETED_DEVICE_FAMILY' => '1',
    'BUNDLE_LOADER' => '$(TEST_HOST)', 'TEST_HOST' => '$(BUILT_PRODUCTS_DIR)/Bemi.app/Bemi'
  })
end
project.save
scheme=Xcodeproj::XCScheme.new
scheme.configure_with_targets(target,tests,launch_target: true)
scheme.save_as(project.path,'Bemi',true)
